import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import "./globals.css";

const fontVariables: CSSProperties = {
  "--font-manrope": '"Manrope", "Segoe UI", "Helvetica Neue", sans-serif',
  "--font-sora": '"Sora", "Trebuchet MS", "Avenir Next", sans-serif',
} as CSSProperties;

export const metadata: Metadata = {
  title: {
    default: "LM Capacitaciones",
    template: "%s | LM Capacitaciones",
  },
  description:
    "Plataforma de cursos online para crear, publicar y vender capacitaciones con video por capítulos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased" style={fontVariables}>
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        <div className="lm-page flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
