"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-context";
import { Settings as SettingsIcon, Languages, ChevronDown } from "lucide-react";
import { CreditPacks } from "@/components/credit-packs";
// User type is now from backend auth

interface SettingsProps {
  user: any; // Backend user type
  onBack: () => void;
  onLogout: () => void;
}

export function Settings({ user, onBack, onLogout }: SettingsProps) {
  const { language, setLanguage, t } = useLanguage();
  const [showLanguageDropdown, setShowLanguageDropdown] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowLanguageDropdown(false);
      }
    };

    if (showLanguageDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showLanguageDropdown]);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-950">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-800 bg-gradient-to-r from-white to-gray-50 dark:from-gray-950 dark:to-gray-900">
        <div className="flex items-center gap-4">
          <img src="/icon.svg" alt="Dinver AI" className="w-8 h-8 rounded-lg" />
          <div>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
              {t("settings.title")}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Manage your account and preferences
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 space-y-8 max-w-2xl mx-auto">
          {/* Account Section */}
          <div className="space-y-6">
            <h2 className="text-sm font-medium text-gray-900 dark:text-white uppercase tracking-wider">
              {t("settings.account")}
            </h2>
            <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-dinver-green to-emerald-600 rounded-xl flex items-center justify-center">
                  <span className="text-lg font-semibold text-white">
                    {user.email?.charAt(0).toUpperCase() || "U"}
                  </span>
                </div>
                <div>
                  <p className="text-base font-semibold text-gray-900 dark:text-white">
                    {user.name || "User"}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {user.email}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Language Section */}
          <div className="space-y-6">
            <h2 className="text-sm font-medium text-gray-900 dark:text-white uppercase tracking-wider">
              {t("settings.language")}
            </h2>
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowLanguageDropdown(!showLanguageDropdown)}
                className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-dinver-green focus:border-transparent w-full"
              >
                <Languages className="h-5 w-5 text-dinver-green" />
                <span className="flex-1 text-left">
                  {language === "hr" ? "Croatian (HR)" : "English (EN)"}
                </span>
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </button>

              {showLanguageDropdown && (
                <div className="absolute top-full left-0 mt-2 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg z-10 overflow-hidden">
                  <button
                    onClick={() => {
                      setLanguage("hr");
                      setShowLanguageDropdown(false);
                    }}
                    className={`w-full px-4 py-3 text-sm font-medium text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors focus:outline-none flex items-center gap-3 ${
                      language === "hr"
                        ? "text-dinver-green bg-dinver-green/5"
                        : "text-gray-900 dark:text-white"
                    }`}
                  >
                    <div
                      className={`w-2 h-2 rounded-full ${
                        language === "hr"
                          ? "bg-dinver-green"
                          : "bg-gray-300 dark:bg-gray-600"
                      }`}
                    />
                    Croatian (HR)
                  </button>
                  <div className="h-px bg-gray-200 dark:bg-gray-700" />
                  <button
                    onClick={() => {
                      setLanguage("en");
                      setShowLanguageDropdown(false);
                    }}
                    className={`w-full px-4 py-3 text-sm font-medium text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors focus:outline-none flex items-center gap-3 ${
                      language === "en"
                        ? "text-dinver-green bg-dinver-green/5"
                        : "text-gray-900 dark:text-white"
                    }`}
                  >
                    <div
                      className={`w-2 h-2 rounded-full ${
                        language === "en"
                          ? "bg-dinver-green"
                          : "bg-gray-300 dark:bg-gray-600"
                      }`}
                    />
                    English (EN)
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Credits Section */}
          <div className="space-y-6">
            <h2 className="text-sm font-medium text-gray-900 dark:text-white uppercase tracking-wider">
              Credits
            </h2>
            <div className="p-4 bg-gradient-to-r from-dinver-green/5 to-emerald-500/5 dark:from-dinver-green/10 dark:to-emerald-500/10 rounded-xl border border-dinver-green/20 dark:border-dinver-green/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-dinver-green to-emerald-600 rounded-xl flex items-center justify-center">
                    <svg
                      className="h-5 w-5 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      Available Credits
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Used for AI image generation and editing
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-dinver-green">
                    {user.credits || 0}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    credits
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <CreditPacks />
              </div>
            </div>
          </div>

          {/* Support Section */}
          <div className="space-y-6">
            <h2 className="text-sm font-medium text-gray-900 dark:text-white uppercase tracking-wider">
              {t("settings.support")}
            </h2>
            <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="space-y-3">
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                  {t("settings.supportText")}
                </p>
                <a
                  href="mailto:info@dinver.eu"
                  className="inline-flex items-center gap-2 text-sm text-dinver-green hover:text-dinver-green/80 font-medium transition-colors"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  info@dinver.eu
                </a>
              </div>
            </div>
          </div>

          {/* Logout Section */}
          <div className="space-y-6">
            <h2 className="text-sm font-medium text-gray-900 dark:text-white uppercase tracking-wider">
              {t("settings.actions")}
            </h2>
            <button
              onClick={onLogout}
              className="w-full p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/30 transition-all duration-200 text-left"
            >
              <div className="flex items-center gap-3 text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium">
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
                {t("settings.signOut")}
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
