"use client";

import React from "react";
import { useLanguage } from "@/components/language-context";
import { MessageSquare, Image as ImageIcon } from "lucide-react";

interface WelcomeScreenProps {
  onSelectOption: (type: "dinver-ai" | "image-edit") => void;
  userCredits: number;
}

export function WelcomeScreen({
  onSelectOption,
  userCredits,
}: WelcomeScreenProps) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-950">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-800 bg-gradient-to-r from-white to-gray-50 dark:from-gray-950 dark:to-gray-900">
        <div className="flex items-center gap-4">
          <img src="/icon.svg" alt="Dinver AI" className="w-8 h-8 rounded-lg" />
          <span className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
            Dinver AI
          </span>
        </div>
      </div>

      {/* Welcome Content */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-2xl w-full text-center">
          <div className="items-center justify-center mx-auto mb-8 w-20 h-20">
            <img
              src="/icon.svg"
              alt="Dinver AI"
              className="h-20 w-20 drop-shadow-sm rounded-lg"
            />
          </div>

          <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 dark:from-white dark:via-gray-200 dark:to-white bg-clip-text text-transparent mb-6">
            Welcome to Dinver AI
          </h1>

          <p className="text-xl text-gray-600 dark:text-gray-400 mb-10 font-medium">
            Choose what you'd like to do today
          </p>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            {/* Ask about restaurants */}
            <div
              className="p-8 border border-gray-200 dark:border-gray-700 rounded-3xl hover:border-green-300 dark:hover:border-green-600 transition-all duration-300 cursor-pointer group hover:shadow-xl hover:shadow-green-500/10 hover:-translate-y-1 bg-gradient-to-br from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50 backdrop-blur-sm"
              onClick={() => onSelectOption("dinver-ai")}
            >
              <div className="w-14 h-14 bg-gradient-to-br from-dinver-green via-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-all duration-300 shadow-lg shadow-dinver-green/20">
                <MessageSquare className="h-7 w-7 text-white drop-shadow-sm" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {t("welcome.pricing.restaurant")}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                Get recommendations, reviews, and information about restaurants
              </p>
              <div className="flex items-center justify-center">
                <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-sm font-medium rounded-full">
                  {t("credits.free")}
                </span>
              </div>
            </div>

            {/* Generate/Edit images */}
            <div
              className={`p-8 border border-gray-200 dark:border-gray-700 rounded-3xl transition-all duration-300 cursor-pointer group bg-gradient-to-br from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50 backdrop-blur-sm ${
                userCredits > 0
                  ? "hover:border-purple-300 dark:hover:border-purple-600 hover:shadow-xl hover:shadow-purple-500/10 hover:-translate-y-1"
                  : "opacity-60 cursor-not-allowed"
              }`}
              onClick={() => userCredits > 0 && onSelectOption("image-edit")}
            >
              <div className="w-14 h-14 bg-gradient-to-br from-purple-500 via-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-all duration-300 shadow-lg shadow-purple-500/20">
                <ImageIcon className="h-7 w-7 text-white drop-shadow-sm" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {t("welcome.pricing.image")}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                Create new images or edit existing ones with AI
              </p>
              <div className="flex items-center justify-center">
                <span
                  className={`px-3 py-1 text-sm font-medium rounded-full ${
                    userCredits > 0
                      ? "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400"
                      : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
                  }`}
                >
                  {userCredits > 0
                    ? t("credits.cost")
                    : t("credits.insufficient")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
