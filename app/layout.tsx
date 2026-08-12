import type { Metadata } from "next";
import "../brand/enforcement/runtime/tokens.css";
import "../design-system/tokens/generated/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "FateZen AI",
  description: "为行动、等待或调整提供个性化时机建议",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
