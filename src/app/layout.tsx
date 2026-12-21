import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "HYPERTROPHY AI — Treinamento orientado pela ciência",
    template: "%s · HYPERTROPHY AI",
  },
  description:
    "Plataforma científica de hipertrofia, treinamento de força, biomecânica e nutrição individualizada. Adaptado ao indivíduo, evolução baseada em dados.",
  applicationName: "HYPERTROPHY AI",
};

export const viewport: Viewport = {
  themeColor: "#0b0e13",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full antialiased" data-theme="dark">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
