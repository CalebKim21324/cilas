import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cilas",
  description: "Double-booking triage and recovered visits, on synthetic data",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
