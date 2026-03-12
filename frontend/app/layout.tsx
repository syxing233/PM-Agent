import "./globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Space_Grotesk } from "next/font/google";

const headingFont = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-heading",
});

export const metadata: Metadata = {
  title: "PM Agent V1",
  description: "Idea Validation Agent for vibe coding decisions",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" className="antialiased">
      <body className={`${headingFont.variable} h-screen w-screen overflow-hidden bg-slate-50 text-slate-800 font-sans`}>
        {children}
      </body>
    </html>
  );
}
