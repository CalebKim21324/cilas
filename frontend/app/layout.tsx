import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "./lib/site";
import { SiteHeader } from "./nav";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: "Cilas", type: "website" },
  twitter: { card: "summary_large_image" },
  title: "Cilas | No-show forecasting for physical therapy",
  description:
    "A working prototype that forecasts no-shows at physical therapy clinics, and shows who to call, which slots to fill and when to double-book. Synthetic data only.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={geist.variable} data-scroll-behavior="smooth">
      <body className="font-sans antialiased">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
