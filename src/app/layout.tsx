import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Dinver AI - Vaš AI asistent za restorane",
  description:
    "Dinver AI pomaže vam pronaći najbolje restorane i urediti slike pomoću napredne AI tehnologije.",
  keywords: ["AI", "restorani", "Dinver", "chat", "editiranje slika"],
  authors: [{ name: "Dinver Team" }],
  viewport: "width=device-width, initial-scale=1",
  robots: "index, follow",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: "Dinver AI",
    description: "Vaš AI asistent za restorane i editiranje slika",
    type: "website",
    locale: "hr_HR",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hr" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
