import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Upload Files", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
