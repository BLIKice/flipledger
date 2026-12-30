import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
});

const DESCRIPTION =
  "Track true net profit across eBay, Facebook Marketplace, Mercari, Poshmark, Kijiji, and local cash flips. Fees, shipping, and mileage included.";

export const metadata: Metadata = {
  title: "FlipCogs — Know your real net profit on every flip",
  description: DESCRIPTION,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="canonical" href="https://flipcogs.com/" />
        <meta property="og:site_name" content="FlipCogs" />
        <meta property="og:title" content="FlipCogs" />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content="https://flipcogs.com/" />
        <meta property="og:image" content="https://flipcogs.com/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://flipcogs.com/og.jpg" />
      </head>
      <body className={`${display.variable} ${sans.variable}`}>{children}</body>
    </html>
  );
}
