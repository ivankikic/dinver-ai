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
    const formData = await request.formData();
    const prompt = formData.get("prompt") as string;
    const image = formData.get("image") as File;
    const userId = formData.get("userId") as string;
    const userEmail = formData.get("userEmail") as string;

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

    if (!image) {
      return NextResponse.json({ error: "Image is required" }, { status: 400 });
    }

    // Validate image file
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const MAX_DIMENSIONS = {
      width: 2048,
      height: 2048,
    };

    if (!allowedTypes.includes(image.type)) {
      return NextResponse.json(
        { error: "Unsupported image format. Use JPEG, PNG, WebP or GIF." },
        { status: 400 }
      );
    }

    if (image.size > maxSize) {
      return NextResponse.json(
        { error: "Image too large. Maximum size is 10MB." },
        { status: 400 }
      );
    }

    // Validate image dimensions
    const isValidDimensions = await validateImageDimensions(
      image,
      MAX_DIMENSIONS
    );
    if (!isValidDimensions) {
      return NextResponse.json(
        {
          error: `Image dimensions too large. Maximum size is ${MAX_DIMENSIONS.width}x${MAX_DIMENSIONS.height} pixels.`,
        },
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

    // Convert image to base64 for Gemini API
    const imageBase64 = await convertImageToBase64(image);
    const originalImageUrl = imageBase64;

    // Call Gemini 2.5 Flash Image API for image editing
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
                  text: `Edit image based on this prompt: ${prompt.trim()}`,
                },
                {
                  inlineData: {
                    mimeType: image.type,
                    data: imageBase64.split(",")[1], // Remove data:image/...;base64, prefix
                  },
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
          error: "Image editing service is temporarily unavailable",
          details: `HTTP ${geminiResponse.status}`,
        },
        { status: 502 }
      );
    }

    console.log("Gemini API response:", geminiResponse);

    const responseData = await geminiResponse.json();

    // Extract image data from Gemini response
    const candidates = responseData.candidates;
    if (!candidates || candidates.length === 0) {
      return NextResponse.json(
        { error: "No edited image generated" },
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

    // Find the image part
    const imagePart = parts.find((part: any) => part.inlineData);

    if (!imagePart?.inlineData) {
      return NextResponse.json(
        { error: "No edited image data found in response" },
        { status: 400 }
      );
    }

    const { mimeType, data } = imagePart.inlineData;
    const editedImageUrl = `data:${mimeType};base64,${data}`;

    const metadata = {
      model: "gemini-2.5-flash-image-preview",
      mimeType,
      edited_at: new Date().toISOString(),
    };

    // Log API cost
    await logApiCost("image_edit", supabaseUser.id, {
      prompt_length: prompt.length,
      image_size: image.size,
      image_type: image.type,
      success: true,
    });

    // Deduct credits after successful edit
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
      edited_image_url: editedImageUrl,
      original_image_url: originalImageUrl || editedImageUrl,
      prompt,
      metadata,
      user: updatedUser, // Return updated user data
    });
  } catch (error) {
    console.error("Error in image edit API:", error);

    return NextResponse.json(
      {
        error: "Internal server error",
        message:
          "Dogodila se greška prilikom obrade slike. Molimo pokušajte ponovo.",
      },
      { status: 500 }
    );
  }
}

// Helper function to validate image dimensions
async function validateImageDimensions(
  file: File,
  maxDimensions: { width: number; height: number }
): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve(
        img.width <= maxDimensions.width && img.height <= maxDimensions.height
      );
    };
    img.onerror = () => resolve(false);
    img.src = URL.createObjectURL(file);
  });
}

// Helper function to convert image to base64 (for mock purposes)
async function convertImageToBase64(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return `data:${file.type};base64,${base64}`;
}

// Health check endpoint
export async function GET() {
  return NextResponse.json({
    status: "healthy",
    service: "image-edit",
    timestamp: new Date().toISOString(),
    note: "Currently using mock responses. Update with actual Nano Banana API when available.",
  });
}
