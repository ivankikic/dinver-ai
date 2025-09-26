import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const accessToken = requestUrl.searchParams.get("access_token");
  const origin = requestUrl.origin;

  // Handle OAuth callback with access token (Google OAuth)
  if (accessToken) {
    try {
      const { data, error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: requestUrl.searchParams.get("refresh_token") || "",
      });

      if (!error && data.user) {
        // User successfully authenticated with Google
        return NextResponse.redirect(`${origin}/`);
      }
    } catch (error) {
      console.error("Auth callback error:", error);
    }
  }

  // Handle OAuth callback with code (other providers)
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // User successfully authenticated
      return NextResponse.redirect(`${origin}/`);
    }
  }

  // If there's an error or no valid auth data, redirect to login with error
  return NextResponse.redirect(`${origin}/?error=auth_error`);
}
