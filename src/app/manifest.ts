import type { MetadataRoute } from "next";
import { DESCRIPTION, SITE_NAME } from "@/lib/site";

/** Makes the site installable: Chrome, Edge and Android offer "Install", and iOS "Add to Home Screen" uses it too. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: DESCRIPTION,
    start_url: "/project",
    scope: "/",
    display: "standalone",
    background_color: "#0b0b0d",
    theme_color: "#2563eb",
    categories: ["developer", "productivity", "utilities"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Project to Script", url: "/project" },
      { name: "Run Code", url: "/run" },
      { name: "Format Convert", url: "/convert/format" },
      { name: "PNG / SVG Convert", url: "/convert/image" },
    ],
  };
}
