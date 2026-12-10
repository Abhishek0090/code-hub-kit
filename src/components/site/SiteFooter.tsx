import Link from "next/link";
import { contactEmail, SITE_NAME, TOOLS } from "@/lib/site";

const link = "text-zinc-600 hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100";

export default function SiteFooter() {
  const email = contactEmail();
  return (
    <footer className="border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-[#0c0c0e]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-3 sm:px-6">
        <div>
          <p className="font-semibold">{SITE_NAME}</p>
          <p className="mt-2 max-w-xs text-zinc-500">Developer tools that run in your browser. Your files stay on your device unless you upload them.</p>
        </div>
        <div>
          <p className="font-medium">Tools</p>
          <ul className="mt-2 space-y-1.5">
            {TOOLS.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className={link}>
                  {t.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-medium">Company</p>
          <ul className="mt-2 space-y-1.5">
            <li>
              <Link href="/privacy" className={link}>
                Privacy policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className={link}>
                Terms of use
              </Link>
            </li>
            {email && (
              <li>
                <a href={`mailto:${email}`} className={link}>
                  Contact
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
    </footer>
  );
}
