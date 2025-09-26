import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { message, threadId, latitude, longitude } = await request.json();

    if (!message?.trim()) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Pozovi Dinver API
    const dinverResponse = await fetch(
      "https://api.dinver.eu/api/app/ai/chat",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          message: message.trim(),
          latitude: latitude || null,
          longitude: longitude || null,
          threadId: threadId || null,
        }),
      }
    );

    if (!dinverResponse.ok) {
      console.error(
        "Dinver API error:",
        dinverResponse.status,
        dinverResponse.statusText
      );
      const errorText = await dinverResponse.text();
      console.error("Error body:", errorText);

      return NextResponse.json(
        {
          error: "Dinver API is temporarily unavailable",
          details: `HTTP ${dinverResponse.status}: ${dinverResponse.statusText}`,
        },
        { status: 500 }
      );
    }

    const responseData = await dinverResponse.json();

    // Očekivani format odgovora od Dinver API-ja
    const aiMessage =
      responseData.response || responseData.message || responseData;

    return NextResponse.json({
      response: aiMessage,
      threadId: responseData.threadId || threadId,
      metadata: {
        tokens_used: responseData.tokens_used,
        processing_time: responseData.processing_time,
        restaurants_found: responseData.restaurants_found,
      },
    });
  } catch (error) {
    console.error("Error in Dinver chat API:", error);

    return NextResponse.json(
      {
        error: "Internal server error",
        message:
          "Dogodila se greška prilikom komunikacije s Dinver AI. Molimo pokušajte ponovo.",
      },
      { status: 500 }
    );
  }
}

// Health check endpoint
export async function GET() {
  try {
    // Test connection to Dinver API
    const testResponse = await fetch("https://api.dinver.eu/api/health", {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    return NextResponse.json({
      status: "healthy",
      dinver_api_status: testResponse.ok ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "unhealthy",
        dinver_api_status: "error",
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
