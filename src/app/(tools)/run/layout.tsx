import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Run Code online: JavaScript, TypeScript, Python",
  description:
    "Run JavaScript, TypeScript and Python in your browser with no setup. Other languages run on the server for signed-in users.",
  alternates: { canonical: "/run" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
