import type { MetadataRoute } from "next";
import { signInMandatory, TOOL_PREFIXES } from "@/lib/access";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Account pages and the API have nothing for a search engine to index.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/login", "/forgot-password", "/reset-password", "/upload", "/scripts", ...(signInMandatory() ? TOOL_PREFIXES : [])] },
    sitemap: new URL("/sitemap.xml", siteUrl()).href,
  };
}
