import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Project to Script: pack a folder into one script",
  description:
    "Turn a project folder or .zip into one Node, Bash or PowerShell script that recreates every file byte for byte, with SHA-256 checks. Runs in your browser.",
  alternates: { canonical: "/project" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
