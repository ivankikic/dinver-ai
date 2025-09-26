import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.NEXT_SUPABASE_SERVICE_ROLE_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Service role client for server-side operations (bypasses RLS)
export const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceKey || supabaseAnonKey
);

// Helper function to make authenticated requests via API route
export const supabaseQuery = async (
  table: string,
  method: "select" | "insert" | "update" | "delete",
  data?: any,
  filters?: Array<{ column: string; operator: string; value: any }>
) => {
  try {
    const response = await fetch("/api/supabase", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        table,
        method,
        data,
        filters,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Request failed");
    }

    return { data: result.data, error: null };
  } catch (error: any) {
    return { data: null, error: { message: error.message } };
  }
};

// Helper function to get authenticated client for custom auth users (fallback)
export const getAuthenticatedSupabaseClient = (user: any) => {
  // Always use supabaseAdmin if available server-side
  if (
    typeof window === "undefined" &&
    supabaseServiceKey &&
    supabaseServiceKey !== supabaseAnonKey
  ) {
    return supabaseAdmin;
  }

  // Client-side fallback (should use supabaseQuery instead)
  const authenticatedClient = createClient(supabaseUrl, supabaseAnonKey);
  return authenticatedClient;
};

// Helper function to get Supabase user by backend user ID (client-side)
export const getSupabaseUserByBackendId = async (backendUserId: string) => {
  try {
    const { data: users, error } = await supabaseQuery("users", "select", "*", [
      { column: "backend_user_id", operator: "eq", value: backendUserId },
    ]);

    if (error) {
      console.error("Error finding user by backend ID:", error);
      return null;
    }

    return users && users.length > 0 ? users[0] : null;
  } catch (error) {
    console.error("Error in getSupabaseUserByBackendId:", error);
    return null;
  }
};

// Server-side version that uses supabaseAdmin directly
export const getSupabaseUserByBackendIdServer = async (
  backendUserId: string
) => {
  try {
    const { data: users, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("backend_user_id", backendUserId);

    if (error) {
      console.error("Error finding user by backend ID (server):", error);
      return null;
    }

    return users && users.length > 0 ? users[0] : null;
  } catch (error) {
    console.error("Error in getSupabaseUserByBackendIdServer:", error);
    return null;
  }
};

// Database Types
export interface SupabaseUser {
  id: string; // Supabase UUID
  backend_user_id: string; // Backend UUID
  email: string;
  name?: string;
  credits: number;
  created_at: string;
  updated_at: string;
}

export interface Thread {
  id: string;
  user_id: string;
  title: string;
  type: "dinver-ai" | "image-edit";
  created_at: string;
  updated_at: string;
  is_archived: boolean;
  location?: {
    latitude: number;
    longitude: number;
    cityName: string;
    address?: string;
  } | null;
  thread_id?: string | null; // Backend thread ID
}

export interface Message {
  id: string;
  thread_id: string;
  user_id: string;
  content: string;
  role: "user" | "assistant";
  image_url?: string;
  created_at: string;
  metadata: any;
}

// Helper function to get current user
export const getCurrentUser = async () => {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
};

// Helper function to create a new user profile
export const createUserProfile = async (
  userId: string,
  email: string,
  name?: string
) => {
  // First check if user already exists
  const existingUser = await getUserProfileClient(userId);
  if (existingUser) {
    console.log("User already exists, returning existing profile");
    return existingUser;
  }

  const { data, error } = await supabase
    .from("users")
    .insert([
      {
        id: userId,
        email,
        name,
        credits: 2, // Default 2 credits for new users
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ])
    .select()
    .single();

  if (error) {
    // If it's a duplicate key error, try to get the existing user
    if (
      error.code === "23505" ||
      error.message?.includes("duplicate key value violates unique constraint")
    ) {
      console.log("Duplicate key error, fetching existing user...");
      const existingUser = await getUserProfileClient(userId);
      if (existingUser) {
        return existingUser;
      }
    }
    throw error;
  }
  return data;
};

// Helper function to get user profile (server-side with admin access)
export const getUserProfile = async (userId: string) => {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();

  if (error && error.code !== "PGRST116") throw error;
  return data;
};

// Helper function to get user profile (client-side)
export const getUserProfileClient = async (userId: string) => {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();

  if (error && error.code !== "PGRST116") throw error;
  return data;
};

// Helper function to generate UUID
export const generateId = () => {
  return crypto.randomUUID();
};

// Helper function to deduct credits (server-side with admin access)
export const deductCredits = async (userId: string, amount: number = 1) => {
  // Use PostgreSQL atomic operation to safely deduct credits
  const { data, error } = await supabaseAdmin.rpc("deduct_user_credits", {
    user_id: userId,
    amount: amount,
  });

  if (error) throw error;
  return data && data.length > 0 ? data[0] : null;
};

// Helper function to ensure user profile exists
export const ensureUserProfile = async (userId: string, userEmail?: string) => {
  let user = await getUserProfile(userId);

  if (!user) {
    console.log("User profile not found, creating with default credits...");
    try {
      // First, try to update existing user if they exist but don't have credits
      const { data: updateData, error: updateError } = await supabaseAdmin
        .from("users")
        .update({ credits: 2 })
        .eq("id", userId)
        .select()
        .single();

      if (updateData) {
        console.log("Updated existing user with credits:", updateData);
        return updateData;
      }

      // If update failed, try to create new user
      const { data, error } = await supabaseAdmin
        .from("users")
        .insert([
          {
            id: userId,
            email: userEmail || `user-${userId.slice(0, 8)}@example.com`,
            credits: 2,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (error) {
        console.error("Error creating user profile:", error);
        return null;
      }

      console.log("Created user profile:", data);
      return data;
    } catch (error) {
      console.error("Error creating user profile:", error);
      return null;
    }
  }

  return user;
};

// Helper function to check if user has enough credits
export const hasEnoughCredits = async (
  userId: string,
  required: number = 1,
  userEmail?: string
) => {
  const user = await ensureUserProfile(userId, userEmail);

  if (!user) {
    console.log("Could not create or find user profile");
    return false;
  }

  if (typeof user.credits !== "number") {
    console.log("User credits is not a number:", user.credits);
    return false;
  }

  const hasCredits = user.credits >= required;

  return hasCredits;
};
