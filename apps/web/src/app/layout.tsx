import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Self-hosted at build time by next/font: no font request reaches Google at runtime.
// Anek (Ek Type, Mumbai) is one family with a width axis: wide and heavy for headlines, normal for reading.
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: { default: "Bazaro Propensity Engine — research prototype", template: "%s · Bazaro Propensity Engine" },
  description:
    "An explainable retail propensity research prototype: premium-category purchasing on real US grocery data, and a clearly simulated membership journey.",
  applicationName: "Bazaro Propensity Engine",
  // No public domain is configured, so nothing is indexed. Set NEXT_PUBLIC_SITE_URL for a real
  // deployment to allow the public pages (the workspace stays noindex either way).
  robots: siteUrl ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: {
    type: "website",
    title: "Bazaro Propensity Engine — research prototype",
    description: "Explainable propensity models on real dunnhumby grocery data, with a clearly labelled synthetic membership simulation.",
  },
  twitter: { card: "summary", title: "Bazaro Propensity Engine — research prototype" },
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // browser extensions add their own attributes to <html> before React starts; that is not our mismatch
    <html lang="en-GB" data-scroll-behavior="smooth" className={anek.variable} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
