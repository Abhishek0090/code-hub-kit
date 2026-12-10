/**
 * SIGN_IN_MANDATORY=yes (the default) or no.
 *
 *   yes  every tool needs a signed-in account. Only the landing page, the legal pages and the login page are open.
 *   no   the browser tools (Project to Script, Run Code, Format Convert, PNG / SVG Convert) are open to everyone. Cloud
 *        upload, Uploaded Files and the server-side features still need an account.
 *
 * Only an explicit no, false, off or 0 turns it off, so a typo keeps the site closed. The proxy reads it on every request.
 * The landing page, sitemap and robots.txt are built ahead of time and read it at build time, so set it the same way
 * for `npm run build` and `npm start`.
 */
export function signInMandatory(): boolean {
  const value = (process.env.SIGN_IN_MANDATORY ?? "yes").trim().toLowerCase();
  return !["no", "false", "off", "0"].includes(value);
}

/** Pages that always need an account, whatever SIGN_IN_MANDATORY says: they show a person's own uploads. */
export const ALWAYS_PRIVATE = ["/upload", "/scripts"];

/** The browser tools: closed when sign-in is mandatory, open otherwise. */
export const TOOL_PREFIXES = ["/project", "/run", "/convert"];

export const isUnder = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
