import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "PNG to SVG and SVG to PNG converter",
  description:
    "Trace a PNG to SVG or export an SVG to PNG at any scale, in your browser. Your images are never uploaded.",
  alternates: { canonical: "/convert/image" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
