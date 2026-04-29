import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MeetingFlow AI",
  description: "MeetingFlow AI helps small teams turn meetings into trackable execution.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
