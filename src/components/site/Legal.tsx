import type { ReactNode } from "react";
import { contactEmail, LEGAL_UPDATED, legalGaps, operatorName } from "@/lib/site";

/** Who "we" are, as the legal pages say it. Falls back to a neutral phrase until SITE_OPERATOR is set. */
export const We = () => <>{operatorName() ?? "the operator of this site"}</>;

export function ContactLine() {
  const email = contactEmail();
  return email ? (
    <a href={`mailto:${email}`} className="text-blue-600 underline-offset-2 hover:underline dark:text-blue-400">
      {email}
    </a>
  ) : (
    <>the contact address on this site</>
  );
}

/** Shared frame: title, date, a warning while the operator details are missing, and readable body text. */
export default function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  const gaps = legalGaps();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-zinc-500">Last updated {LEGAL_UPDATED}</p>
      {gaps.length > 0 && (
        <p role="note" className="mt-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Not ready to publish: set {gaps.join(" and ")} and rebuild, so this page names who runs the site.
        </p>
      )}
      <div className="mt-8 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300 [&_h2]:mt-10 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-zinc-900 dark:[&_h2]:text-zinc-100 [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </article>
  );
}
