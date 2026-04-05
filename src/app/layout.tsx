import type { Metadata } from "next";
import { Space_Grotesk, Space_Mono } from "next/font/google";

import { TopNav } from "@/components/layout/top-nav";

import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "NightBreath",
    template: "%s | NightBreath",
  },
  description:
    "NightBreath visualizes nighttime heat injustice and intervention pathways for climate adaptation and resilience.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--bg-base)] text-slate-100">
        <div className="site-bg min-h-screen">
          <TopNav />
          <div className="mx-auto w-full max-w-[1400px] px-4 md:px-8">{children}</div>
        </div>
      </body>
    </html>
  );
}
