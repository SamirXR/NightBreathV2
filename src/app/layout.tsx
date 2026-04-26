import type { Metadata } from "next";
import { Space_Grotesk, Space_Mono } from "next/font/google";

import { TopNav } from "@/components/layout/top-nav";
import { PageTransition } from "@/components/layout/page-transition";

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
          <div className="nb-orb nb-orb--cyan" />
          <div className="nb-orb nb-orb--violet" />
          <div className="nb-orb nb-orb--amber" />
          <TopNav />
          <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 md:px-8">
            <PageTransition>{children}</PageTransition>
          </div>
        </div>
      </body>
    </html>
  );
}
