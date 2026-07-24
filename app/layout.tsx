import type { Metadata } from "next";
import { Amiri, Outfit } from "next/font/google";
import "./globals.css";

const amiri = Amiri({
  subsets: ["latin", "arabic"],
  weight: ["400", "700"],
  variable: "--font-display",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Artisanat Maroc — Extraction PDF",
  description:
    "Extrayez les données d'artisanat marocain depuis un PDF vers des tableaux",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${amiri.variable} ${outfit.variable}`}>
      <body>{children}</body>
    </html>
  );
}
