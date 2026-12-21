import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Rekap — Know your customers. Bring them back.",
  description:
    "Rekap collects WhatsApp feedback from restaurant customers in one emoji — and turns it into a customer base you own, with birthday and win-back promotions. A GatekeeperAI product.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-bg text-ink font-sans antialiased">{children}</body>
    </html>
  );
}
