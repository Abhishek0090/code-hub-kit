import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Account pages and the API have nothing for a search engine to index.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/login", "/upload", "/scripts"] },
    sitemap: new URL("/sitemap.xml", siteUrl()).href,
  };
}
