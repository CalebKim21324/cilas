import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demo | Cilas",
  description: "Work through a synthetic clinic's call list, and see what Cilas would do with each answer.",
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
