"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-context";
import { ShoppingCart, X, Star } from "lucide-react";

interface CreditPack {
  id: "100" | "350" | "1000";
  credits: number;
  price: string;
  popular?: boolean;
}

const creditPacks: CreditPack[] = [
  {
    id: "100",
    credits: 100,
    price: "9.99 €",
  },
  {
    id: "350",
    credits: 350,
    price: "24.99 €",
    popular: true,
  },
  {
    id: "1000",
    credits: 1000,
    price: "59.99 €",
  },
];

export function CreditPacks() {
  const { t } = useLanguage();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getPaymentLink = (packId: string): string | undefined => {
    const link100 = process.env.NEXT_PUBLIC_STRIPE_LINK_100;
    const link350 = process.env.NEXT_PUBLIC_STRIPE_LINK_350;
    const link1000 = process.env.NEXT_PUBLIC_STRIPE_LINK_1000;

    console.log(link100, link350, link1000);

    if (packId === "100") return link100;
    if (packId === "350") return link350;
    if (packId === "1000") return link1000;
    return undefined;
  };

  const handlePurchaseClick = (packId: string) => {
    const paymentLink = getPaymentLink(packId);

    if (paymentLink) {
      setIsModalOpen(false); // Zatvori modal
      window.open(paymentLink, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <>
      {/* Buy More Credits Button */}
      <Button
        onClick={() => setIsModalOpen(true)}
        className="w-full bg-dinver-green hover:bg-dinver-green/90 text-white font-medium"
      >
        <ShoppingCart className="h-4 w-4 mr-2" />
        {t("credits.purchase.title")}
      </Button>

      {/* Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  {t("credits.purchase.title")}
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {t("credits.purchase.description")}
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {creditPacks.map((pack) => {
                  const paymentLink = getPaymentLink(pack.id);
                  const isDisabled = !paymentLink;

                  return (
                    <div
                      key={pack.id}
                      className={`relative bg-gray-50 dark:bg-gray-700 rounded-xl border-2 p-6 transition-all duration-200 hover:shadow-lg ${
                        pack.popular
                          ? "border-dinver-green shadow-md"
                          : "border-gray-200 dark:border-gray-600"
                      }`}
                    >
                      {pack.popular && (
                        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                          <span className="bg-dinver-green text-white text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1">
                            <Star className="h-3 w-3" />
                            {t("credits.purchase.mostPopular")}
                          </span>
                        </div>
                      )}

                      <div className="text-center space-y-4">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                            {pack.id === "100" && t("credits.purchase.starter")}
                            {pack.id === "350" && t("credits.purchase.popular")}
                            {pack.id === "1000" && t("credits.purchase.pro")}
                          </h3>
                          <p className="text-2xl font-bold text-dinver-green mt-2">
                            {pack.price}
                          </p>
                        </div>

                        <div>
                          <div className="text-3xl font-bold text-gray-900 dark:text-white">
                            {pack.credits.toLocaleString()}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {t("credits.purchase.credits")}
                          </div>
                        </div>

                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {pack.id === "100" &&
                            t("credits.purchase.starterDesc")}
                          {pack.id === "350" &&
                            t("credits.purchase.popularDesc")}
                          {pack.id === "1000" && t("credits.purchase.proDesc")}
                        </p>

                        <Button
                          onClick={() => handlePurchaseClick(pack.id)}
                          disabled={isDisabled}
                          className={`w-full ${
                            pack.popular
                              ? "bg-dinver-green hover:bg-dinver-green/90"
                              : "bg-dinver-green hover:bg-dinver-green/90"
                          } text-white font-medium`}
                        >
                          {isDisabled
                            ? t("credits.purchase.unavailable")
                            : t("credits.purchase.continue")}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
