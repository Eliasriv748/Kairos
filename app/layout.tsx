import type { Metadata } from "next";
// Global styles load in cascade order. Page-specific styles live beside their components.
import "./styles/globals.css";
import "./styles/coin.css";
import "./styles/responsive.css";
import "./styles/palette.css";
import "./styles/interiors.css";
import "./styles/shopping.css";
import "./styles/brass-home.css";
import { env } from "@/lib/env";
// Default search metadata, share image settings, and browser icon.
export const metadata: Metadata = {
  title: {
    default: "KAIROS — Tea, Fragrance & Meaningful Moments",
    template: "%s | KAIROS",
  },
  description:
    "Japanese-inspired tea and niche fragrance. A new meeting of ritual and sensory discovery in New York City.",
  metadataBase: new URL(env().SITE_URL),
  openGraph: { type: "website", siteName: "Kairos", locale: "en_US" },
  icons: { icon: "/assets/kairos-mark.svg" },
  robots: { index: env().COMMERCE_PROVIDER !== "demo", follow: true },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
