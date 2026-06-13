import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "值班排表系统",
  description: "智能化值班排班管理",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50">{children}</body>
    </html>
  );
}
