import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Admin Registry Console | NavSafe Classification & Survey",
  description:
    "Authorized NavSafe Classification & Survey administrative portal for vessel certificate issuance, validity management, and QR verification code generation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-[#f3f6fa] text-[#0f2138]">{children}</body>
    </html>
  );
}
