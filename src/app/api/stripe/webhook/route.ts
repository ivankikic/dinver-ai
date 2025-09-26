import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-08-27.basil",
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const headersList = await headers();
    const signature = headersList.get("stripe-signature");

    if (!signature) {
      console.error("No Stripe signature found");
      return NextResponse.json({ error: "No signature" }, { status: 400 });
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET!
      );
    } catch (err: unknown) {
      const error = err as Error;
      console.error("Webhook signature verification failed:", error.message);
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    // Handle the event
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutSessionCompleted(event.data.object);
        break;
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}

async function handleCheckoutSessionCompleted(
  session: Stripe.Checkout.Session
) {
  try {
    console.log("Processing checkout session:", session.id);

    // Get customer email from session
    const customerEmail = session.customer_details?.email;
    if (!customerEmail) {
      console.error("No customer email found in session");
      return;
    }

    // Get line items to determine credit amount
    const lineItems = await stripe.checkout.sessions.listLineItems(session.id);

    if (lineItems.data.length === 0) {
      console.error("No line items found in session");
      return;
    }

    // Extract credits from product metadata
    const lineItem = lineItems.data[0];
    const productId = lineItem.price?.product;

    if (!productId) {
      console.error("No product ID found in line item");
      return;
    }

    // Get product details
    const product = await stripe.products.retrieve(productId as string);
    const creditsToAdd = parseInt(product.metadata?.credits || "0");

    if (creditsToAdd === 0) {
      console.error("No credits found in product metadata");
      return;
    }

    console.log(`Adding ${creditsToAdd} credits to user: ${customerEmail}`);

    // Find user by email
    const { data: users, error: userError } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("email", customerEmail)
      .limit(1);

    if (userError) {
      console.error("Error finding user:", userError);
      return;
    }

    if (!users || users.length === 0) {
      console.error("User not found:", customerEmail);
      return;
    }

    const user = users[0];

    // Add credits to user account
    const { error: updateError } = await supabaseAdmin
      .from("users")
      .update({
        credits: user.credits + creditsToAdd,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (updateError) {
      console.error("Error updating user credits:", updateError);
      return;
    }

    console.log(
      `Successfully added ${creditsToAdd} credits to user ${customerEmail}. New balance: ${
        user.credits + creditsToAdd
      }`
    );
  } catch (error) {
    console.error("Error handling checkout session:", error);
  }
}
