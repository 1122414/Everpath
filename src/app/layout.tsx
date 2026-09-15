import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import "./globals.css";

const handwriting = localFont({
  src: "../../public/fonts/everpath-handwriting.woff",
  variable: "--font-handwriting",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "万径 Everpath",
  description: "记录你走过的路，也找到下一条路。",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN" className={`${handwriting.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
