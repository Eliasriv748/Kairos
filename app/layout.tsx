import type { Metadata } from "next";
import "./globals.css";
import "./coin.css";
import "./responsive.css";
import "./palette.css";
import "./interiors.css";
import "./shopping.css";
import "./brass-home.css";
import { env } from "@/lib/env";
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
