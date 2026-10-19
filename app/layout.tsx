import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "KAIROS — Digital Experience Exploration",
    template: "%s | KAIROS",
  },
  description:
    "Two creative directions for KAIROS. A tea-inspired boutique of fragrance, ritual, and considered objects.",
  robots: { index: false, follow: false },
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
