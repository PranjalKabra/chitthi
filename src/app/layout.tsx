import type { Metadata } from "next";
import { Kalam, Lora, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const kalam = Kalam({
  subsets: ["latin", "devanagari"],
  variable: "--font-kalam",
  weight: ["300", "400", "700"],
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  weight: ["400", "500", "600"],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Chitthi — Slow Family Letters",
  description:
    "A calm, voice-first family letterbox for students, parents, and elders.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${lora.variable} ${jakarta.variable} ${kalam.variable}`}>
      <body className="min-h-screen bg-paper text-ink">{children}</body>
    </html>
  );
}