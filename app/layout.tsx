import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { env, isIndexable } from "@/lib/config/env";
import { site } from "@/lib/config/site";

import "./globals.css";

const sourceSerif = localFont({
  src: "../public/fonts/source-serif-4-latin.woff2",
  variable: "--font-source-serif",
  display: "swap",
  weight: "200 900",
  preload: true,
});

const inter = localFont({
  src: "../public/fonts/inter-latin.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
  preload: true,
});

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: {
    default: `${site.name} — ${site.author}`,
    template: `%s — ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.author }],
  creator: site.author,
  formatDetection: { telephone: false, email: false, address: false },
  ...(env.verification.google || env.verification.bing
    ? {
        verification: {
          ...(env.verification.google
            ? { google: env.verification.google }
            : {}),
          ...(env.verification.bing ? { other: { "msvalidate.01": env.verification.bing } } : {}),
        },
      }
    : {}),
  robots: isIndexable
    ? { index: true, follow: true }
    : { index: false, follow: false, nocache: true },
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: site.name,
    title: `${site.name} — ${site.author}`,
    description: site.description,
    images: [
      {
        url: "/images/book-cover-3d.jpg",
        width: 512,
        height: 768,
        alt: `Cover of ${site.name}: ${site.subtitle} by ${site.author}.`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.author}`,
    description: site.description,
    images: ["/images/book-cover-3d.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0c2338",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={site.locale} className={`${sourceSerif.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
