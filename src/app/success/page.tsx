"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { CheckCircle, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SuccessPage() {
  useEffect(() => {
    // Refresh user data after successful payment
    if (typeof window !== "undefined") {
      // Send message to parent window to refresh user data
      window.parent.postMessage({ type: "PAYMENT_SUCCESS" }, "*");
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-gray-900 dark:to-green-900/20 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-8 w-8 text-white" />
          </div>

          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Uspješna kupnja!
          </h1>

          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Vaši krediti će biti dodani u račun u sljedećih nekoliko minuta.
          </p>

          <Button
            asChild
            className="w-full bg-dinver-green hover:bg-dinver-green/90"
          >
            <Link href="/" className="flex items-center justify-center gap-2">
              <Home className="h-4 w-4" />
              Povratak na aplikaciju
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
