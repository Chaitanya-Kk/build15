import type { Metadata, Viewport } from "next";
import { event } from "@/lib/event";
import { introBootstrap } from "@/lib/intro";
import "./styles";

const socialImage = {
  url: "/assets/social-preview.jpg",
  width: 1200,
  height: 630,
  alt: "BUILD/15 — Agentic AI Edition · 13–28 December 2026",
};

export const metadata: Metadata = {
  metadataBase: new URL(event.site),
  title: event.title,
  description: event.description,
  alternates: { canonical: "/" },
  applicationName: event.name,
  openGraph: {
    type: "website",
    title: event.title,
    description: event.description,
    url: event.site,
    siteName: event.name,
    images: [socialImage],
  },
  twitter: {
    card: "summary_large_image",
    title: event.title,
    description: event.description,
    images: [socialImage.url],
  },
};

export const viewport: Viewport = {
  themeColor: "#080b12",
  colorScheme: "dark",
};

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introBootstrap }} />
        <link rel="preload" href="/assets/blue-silk.webp" as="image" />
      </head>
      <body>{children}</body>
    </html>
  );
}
