"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/components/language-context";
import { Loader2, Eye, EyeOff, Languages } from "lucide-react";
import { authService } from "@/lib/auth";

export function AuthForm() {
  const { language, setLanguage, t } = useLanguage();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setError("");
    setSuccess("");

    // Validation
    if (!email || !password) {
      setError(t("auth.error.emailRequired"));
      return;
    }

    if (mode === "register") {
      if (!firstName || !lastName) {
        setError("First name and last name are required");
        return;
      }

      if (password.length < 6) {
        setError(t("auth.error.passwordLength"));
        return;
      }

      if (password !== confirmPassword) {
        setError(t("auth.error.passwordsMatch"));
        return;
      }
    }

    setIsLoading(true);

    try {
      if (mode === "login") {
        await authService.login({ email, password });
        setSuccess(t("auth.success.login"));
        // Trigger page reload to update auth state
        window.location.reload();
      } else {
        await authService.register({
          firstName,
          lastName,
          email,
          password,
        });
        setSuccess(t("auth.success.register"));
        // Trigger page reload to update auth state
        window.location.reload();
      }
    } catch (error: any) {
      console.error("Auth error:", error);

      // Map backend errors to our translation keys
      const errorMessage = error.message || "An error occurred";

      if (errorMessage.includes("Invalid email or password")) {
        setError(t("auth.error.invalidCredentials"));
      } else if (errorMessage.includes("Email already exists")) {
        setError(t("auth.error.userExists"));
      } else if (errorMessage.includes("email")) {
        setError(t("auth.error.emailRequired"));
      } else if (errorMessage.includes("password")) {
        setError(t("auth.error.passwordRequired"));
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Language Selector in top right corner */}
      <div className="flex justify-end p-6">
        <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
          <button
            onClick={() => setLanguage("hr")}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 ${
              language === "hr"
                ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
            disabled={isLoading}
          >
            HR
          </button>
          <button
            onClick={() => setLanguage("en")}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 ${
              language === "en"
                ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
            disabled={isLoading}
          >
            EN
          </button>
        </div>
      </div>

      {/* Main content centered */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div>
            <h1 className="text-center text-3xl font-bold text-gray-900 dark:text-white">
              {t("auth.title")}
            </h1>
            <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
              {mode === "login"
                ? t("auth.login.subtitle")
                : t("auth.register.subtitle")}
            </p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              {mode === "register" && (
                <>
                  <div>
                    <Input
                      id="firstName"
                      name="firstName"
                      type="text"
                      autoComplete="given-name"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First Name"
                      disabled={isLoading}
                    />
                  </div>
                  <div>
                    <Input
                      id="lastName"
                      name="lastName"
                      type="text"
                      autoComplete="family-name"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Last Name"
                      disabled={isLoading}
                    />
                  </div>
                </>
              )}

              <div>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("auth.email")}
                  disabled={isLoading}
                />
              </div>

              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("auth.password")}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </button>
              </div>

              {mode === "register" && (
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t("auth.confirmPassword")}
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4 text-gray-400" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-400" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div className="text-red-600 dark:text-red-400 text-sm text-center">
                {error}
              </div>
            )}

            {success && (
              <div className="text-green-600 dark:text-green-400 text-sm text-center">
                {success}
              </div>
            )}

            <div>
              <Button
                type="submit"
                className="group relative w-full flex justify-center"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    {mode === "login"
                      ? t("auth.loading.login")
                      : t("auth.loading.register")}
                  </>
                ) : (
                  <>{mode === "login" ? t("auth.login") : t("auth.register")}</>
                )}
              </Button>
            </div>

            <div className="text-center">
              <button
                type="button"
                className="font-medium text-dinver-green hover:text-dinver-green/80 dark:text-dinver-green dark:hover:text-dinver-green/80"
                onClick={() => {
                  setMode(mode === "login" ? "register" : "login");
                  setError("");
                  setSuccess("");
                }}
                disabled={isLoading}
              >
                {mode === "login"
                  ? t("auth.switchToRegister")
                  : t("auth.switchToLogin")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
