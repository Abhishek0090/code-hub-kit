/**
 * Facts about the public site, used by the landing page, the legal pages, the sitemap and the page metadata.
 *
 *   BETTER_AUTH_URL   the site's public address; also the base of every canonical and social-card URL
 *   SITE_OPERATOR     who runs the site, as the legal pages name them (a person or a company)
 *   CONTACT_EMAIL     where people send privacy and support requests
 *
 * These are read when the pages are built, so set them before `npm run build`.
 */
export const SITE_NAME = "Code Hub";
export const TAGLINE = "Developer tools that run in your browser";
export const DESCRIPTION =
  "Turn a project folder into one script, run JavaScript, TypeScript and Python and convert JSON, YAML and images. Your files stay in your browser.";

/** The date the privacy policy and terms were last changed. Update it when you edit them. */
export const LEGAL_UPDATED = "8 December 2026";

export function siteUrl(): URL {
  try {
    return new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}

/** Visit statistics (Plausible) and error reports (Sentry) are on only when their variables were set at build time. The privacy policy follows. */
export const analyticsOn = () => Boolean(process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN);
export const errorReportsOn = () => Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN);

export const operatorName = () => process.env.SITE_OPERATOR?.trim() || null;
export const contactEmail = () => process.env.CONTACT_EMAIL?.trim() || null;

/** Names what is still missing before the legal pages can be published. Empty when ready. */
export function legalGaps(): string[] {
  return [operatorName() ? "" : "SITE_OPERATOR", contactEmail() ? "" : "CONTACT_EMAIL"].filter(Boolean);
}

export interface Tool {
  href: string;
  title: string;
  /** One line for cards. */
  summary: string;
  /** Where it runs, which decides the badge and what the privacy page says. */
  runs: "browser" | "account";
  /** Needs an account (and the server) for some or all of it. */
  note?: string;
}

/** The public tool list: the landing page cards and the sitemap both read this. */
export const TOOLS: Tool[] = [
  {
    href: "/project",
    title: "Project to Script",
    summary: "Turn a project folder or .zip into one script that recreates every file, byte for byte, on any machine.",
    runs: "browser",
  },
  {
    href: "/run",
    title: "Run Code",
    summary: "Run JavaScript, TypeScript and Python in the page. Other languages run on the server.",
    runs: "browser",
    note: "Other languages need an account.",
  },
  {
    href: "/convert/format",
    title: "Format Convert",
    summary: "JSON, YAML, CSV, TypeScript types, Base64 and URL encoding, converted as you type.",
    runs: "browser",
  },
  {
    href: "/convert/image",
    title: "PNG / SVG Convert",
    summary: "Trace a PNG to SVG, or export an SVG to PNG at any scale.",
    runs: "browser",
  },
  {
    href: "/upload",
    title: "Upload Files",
    summary: "Send files to your own private space, then pick them up on another device with the same account.",
    runs: "account",
    note: "Needs an account.",
  },
];

/** Pages search engines should list. Account pages are left out on purpose. */
export const PUBLIC_PATHS = ["/", ...TOOLS.filter((t) => t.runs === "browser").map((t) => t.href), "/privacy", "/terms"];
