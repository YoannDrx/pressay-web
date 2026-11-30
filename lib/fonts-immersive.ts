import { Inter } from "next/font/google";

/**
 * Display and interface face of the landing, self-hosted by next/font like
 * the rest of the public site. Only the landing imports it, so the other
 * public pages never preload it.
 */
export const display = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
});
