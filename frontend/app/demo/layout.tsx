import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demo | Cilas",
  description: "Look through two months of synthetic clinic schedules, and see which slots Cilas would double-book.",
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
