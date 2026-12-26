import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { profile } from "@/lib/portfolio";
import "./globals.css";

const funnelDisplay = localFont({ src: "./fonts/funnel-display.woff2", weight: "300 800", variable: "--font-funnel-display" });
const funnelSans = localFont({ src: "./fonts/funnel-sans.woff2", weight: "300 800", variable: "--font-funnel-sans" });
const jetbrainsMono = localFont({ src: "./fonts/jetbrains-mono.woff2", weight: "100 800", variable: "--font-jetbrains-mono" });

const title = `${profile.name}, full-stack developer`;
const description =
  "Full-stack developer in Karachi with 3+ years of experience in React, Next.js, React Native, Node.js and MongoDB. See live projects and a working ride-sharing demo.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", siteName: profile.name },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#0c2236", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${funnelDisplay.variable} ${funnelSans.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
