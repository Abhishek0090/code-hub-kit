import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Format Convert: JSON, YAML, CSV, Base64",
  description:
    "Convert JSON, YAML, CSV, TypeScript types, TypeScript to JavaScript, Base64 and URL encoding as you type. Nothing leaves your browser.",
  alternates: { canonical: "/convert/format" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
