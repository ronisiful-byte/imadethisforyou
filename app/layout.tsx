import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.css";

const SITE_DESCRIPTION =
  "Write a private letter, choose its fireworks, and seal it in your browser. One link, one QR card, and a show that fades on its own.";

export const metadata: Metadata = {
  title: {
    default: "imadethisforyou — a private letter in fireworks",
    template: "%s · imadethisforyou",
  },
  description: SITE_DESCRIPTION,
  applicationName: "imadethisforyou",
  authors: [{ name: "Ronisiful" }],
  creator: "Ronisiful",
  keywords: [
    "private letter",
    "fireworks",
    "encrypted message",
    "self-destructing link",
    "QR card",
  ],
  openGraph: {
    title: "imadethisforyou — a private letter in fireworks",
    description: SITE_DESCRIPTION,
    type: "website",
    siteName: "imadethisforyou",
  },
  twitter: {
    card: "summary",
    title: "imadethisforyou — a private letter in fireworks",
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#03050d",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="site-bg">{children}</body>
    </html>
  );
}
