// Auth service for communicating with backend API

interface User {
  id: string;
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  credits: number;
  created_at: string;
  updated_at: string;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.dinver.eu";
const API_KEY = process.env.NEXT_PUBLIC_X_API_KEY || process.env.X_API_KEY;

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterCredentials {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  referralCode?: string;
}

interface AuthResponse {
  message: string;
  user: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    role: string;
    language: string;
    banned: boolean;
  };
  token: string;
  refreshToken: string;
  referralApplied?: boolean;
  referralCode?: string;
  referrer?: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface AuthError {
  error: string;
}

class AuthService {
  private getHeaders(includeAuth = false): HeadersInit {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };

    if (API_KEY) {
      headers["x-api-key"] = API_KEY;
    }

    if (includeAuth) {
      const token = this.getAccessToken();
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  private getAccessToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("access_token");
  }

  private getRefreshToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("refresh_token");
  }

  private setTokens(accessToken: string, refreshToken: string): void {
    if (typeof window === "undefined") return;
    localStorage.setItem("access_token", accessToken);
    localStorage.setItem("refresh_token", refreshToken);
  }

  private clearTokens(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_profile");
  }

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/api/app/auth/register`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(credentials),
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error((data as AuthError).error || "Registration failed");
    }

    const authData = data as AuthResponse;
    this.setTokens(authData.token, authData.refreshToken);

    // Store user profile
    if (typeof window !== "undefined") {
      localStorage.setItem("user_profile", JSON.stringify(authData.user));
    }

    return authData;
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/api/app/auth/login`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(credentials),
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error((data as AuthError).error || "Login failed");
    }

    const authData = data as AuthResponse;
    this.setTokens(authData.token, authData.refreshToken);

    // Store user profile
    if (typeof window !== "undefined") {
      localStorage.setItem("user_profile", JSON.stringify(authData.user));
    }

    return authData;
  }

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE_URL}/api/app/auth/logout`, {
        method: "POST",
        headers: this.getHeaders(true),
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      this.clearTokens();
    }
  }

  async checkAuth(): Promise<{
    isAuthenticated: boolean;
    accessToken?: string;
  }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/app/auth/check-auth`, {
        method: "GET",
        headers: this.getHeaders(true),
        credentials: "include",
      });

      const data = await response.json();

      if (response.ok && data.isAuthenticated) {
        // If we got a new access token, store it
        if (data.accessToken) {
          const refreshToken = this.getRefreshToken();
          if (refreshToken) {
            this.setTokens(data.accessToken, refreshToken);
          }
        }
        return { isAuthenticated: true, accessToken: data.accessToken };
      } else {
        this.clearTokens();
        return { isAuthenticated: false };
      }
    } catch (error) {
      console.error("Auth check failed:", error);
      this.clearTokens();
      return { isAuthenticated: false };
    }
  }

  async refreshTokens(): Promise<string | null> {
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) {
        throw new Error("No refresh token available");
      }

      const response = await fetch(`${API_BASE_URL}/api/app/auth/refresh`, {
        method: "POST",
        headers: {
          ...this.getHeaders(),
          "x-refresh-token": refreshToken,
        },
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Token refresh failed");
      }

      this.setTokens(data.token, data.refreshToken);

      // Update user profile if provided
      if (data.user && typeof window !== "undefined") {
        localStorage.setItem("user_profile", JSON.stringify(data.user));
      }

      return data.token;
    } catch (error) {
      console.error("Token refresh failed:", error);
      this.clearTokens();
      return null;
    }
  }

  getCurrentUser(): User | null {
    if (typeof window === "undefined") return null;

    const userProfile = localStorage.getItem("user_profile");
    if (!userProfile) return null;

    try {
      const profile = JSON.parse(userProfile);
      // Map backend user format to our User interface
      return {
        id: profile.userId,
        email: profile.email,
        name: `${profile.firstName} ${profile.lastName}`,
        firstName: profile.firstName,
        lastName: profile.lastName,
        credits: profile.credits || 2, // Use credits from backend or default to 2
        created_at: profile.created_at || new Date().toISOString(),
        updated_at: profile.updated_at || new Date().toISOString(),
      };
    } catch (error) {
      console.error("Error parsing user profile:", error);
      return null;
    }
  }

  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  // Google OAuth login
  async googleLogin(googleCredentials: {
    email: string;
    firstName: string;
    lastName: string;
    photoURL?: string;
    provider: string;
  }): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/api/app/auth/social-login`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(googleCredentials),
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error((data as AuthError).error || "Google login failed");
    }

    const authData = data as AuthResponse;
    this.setTokens(authData.token, authData.refreshToken);

    // Store user profile
    if (typeof window !== "undefined") {
      localStorage.setItem("user_profile", JSON.stringify(authData.user));
    }

    return authData;
  }
}

export const authService = new AuthService();
export type { LoginCredentials, RegisterCredentials, AuthResponse };
