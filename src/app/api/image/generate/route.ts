import { NextRequest, NextResponse } from "next/server";
import {
  supabaseAdmin,
  getSupabaseUserByBackendIdServer,
} from "@/lib/supabase";

// Rate limiting
const rateLimit = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = {
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 10, // max 10 requests per minute per user
};

// Helper function to check rate limit
function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const userLimit = rateLimit.get(userId);

  if (!userLimit || now > userLimit.resetTime) {
    rateLimit.set(userId, { count: 1, resetTime: now + RATE_LIMIT.windowMs });
    return true;
  }

  if (userLimit.count >= RATE_LIMIT.maxRequests) {
    return false;
  }

  userLimit.count++;
  return true;
}

// Helper function to log API costs
async function logApiCost(operation: string, userId: string, metadata: any) {
  try {
    await supabaseAdmin.from("api_costs").insert({
      operation,
      model: "gemini-2.5-flash-image-preview",
      cost_estimate: 0.01, // Estimated cost per request
      user_id: userId,
      metadata,
      created_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error logging API cost:", error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { prompt, userId, userEmail } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Check rate limit
    if (!checkRateLimit(userId)) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    // Find Supabase user by backend user ID
    const supabaseUser = await getSupabaseUserByBackendIdServer(userId);
    if (!supabaseUser) {
      return NextResponse.json(
        { error: "User not found in database" },
        { status: 404 }
      );
    }

    // Check if user has enough credits
    if (supabaseUser.credits < 1) {
      return NextResponse.json(
        { error: "Insufficient credits" },
        { status: 403 }
      );
    }

    if (!prompt?.trim()) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 }
      );
    }

    const GEMINI_API_KEY = process.env.NANO_BANANA_API_KEY;

    if (!GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "Gemini API key not configured" },
        { status: 500 }
      );
    }

    // Call Gemini 2.5 Flash Image API for image generation
    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Generate an image based on this prompt: ${prompt.trim()}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 1024,
          },
        }),
      }
    );

    if (!geminiResponse.ok) {
      console.error(
        "Gemini API error:",
        geminiResponse.status,
        geminiResponse.statusText
      );
      const errorText = await geminiResponse.text();
      console.error("Error body:", errorText);

      return NextResponse.json(
        {
          error: "Image generation service is temporarily unavailable",
          details: `HTTP ${geminiResponse.status}`,
        },
        { status: 502 }
      );
    }

    const responseData = await geminiResponse.json();

    // Extract image data from Gemini response
    const candidates = responseData.candidates;
    if (!candidates || candidates.length === 0) {
      return NextResponse.json(
        { error: "No image generated" },
        { status: 400 }
      );
    }

    const candidate = candidates[0];

    const parts = candidate.content?.parts;

    if (!parts || parts.length === 0) {
      return NextResponse.json(
        { error: "No image data in response" },
        { status: 400 }
      );
    }

    // Check if response contains text instead of image
    const textPart = parts.find((part: any) => part.text);
    if (textPart?.text && !parts.find((part: any) => part.inlineData)) {
      // Gemini returned text instead of image
      return NextResponse.json(
        {
          error: "Unable to create image",
          message:
            "Gemini couldn't create an image based on your prompt. Please try describing a visual scene, object, or concept that can be drawn or illustrated.",
          geminiResponse: textPart.text,
          noCreditsDeducted: true,
        },
        { status: 400 }
      );
    }

    // Find the image part
    const imagePart = parts.find((part: any) => part.inlineData);

    if (!imagePart?.inlineData) {
      return NextResponse.json(
        {
          error: "No image data found in response",
          message:
            "The AI generated a response but no image was created. Please try describing something visual that can be illustrated.",
          noCreditsDeducted: true,
        },
        { status: 400 }
      );
    }

    const { mimeType, data } = imagePart.inlineData;
    const imageUrl = `data:${mimeType};base64,${data}`;

    // Log API cost
    await logApiCost("image_generate", supabaseUser.id, {
      prompt_length: prompt.length,
      success: true,
    });

    // Deduct credits after successful generation
    let updatedUser = null;
    try {
      const newCredits = supabaseUser.credits - 1;
      const { data: updatedUsers, error: updateError } = await supabaseAdmin
        .from("users")
        .update({
          credits: newCredits,
          updated_at: new Date().toISOString(),
        })
        .eq("id", supabaseUser.id)
        .select();

      if (updateError) {
        console.error("Error deducting credits:", updateError);
      } else {
        updatedUser =
          updatedUsers && updatedUsers.length > 0 ? updatedUsers[0] : null;
      }
    } catch (creditError) {
      console.error("Error deducting credits:", creditError);
      // Don't fail the request if credit deduction fails, but log it
    }

    return NextResponse.json({
      success: true,
      image_url: imageUrl,
      prompt: prompt.trim(),
      metadata: {
        model: "gemini-2.5-flash-image-preview",
        mimeType,
        generated_at: new Date().toISOString(),
      },
      user: updatedUser, // Return updated user data
    });
  } catch (error) {
    console.error("Error in image generation API:", error);

    return NextResponse.json(
      {
        error: "Internal server error",
        message:
          "An error occurred while generating the image. Please try again.",
      },
      { status: 500 }
    );
  }
}

// Health check endpoint
export async function GET() {
  return NextResponse.json({
    status: "healthy",
    service: "image-generation",
    timestamp: new Date().toISOString(),
    note: "Gemini image generation service",
  });
}
