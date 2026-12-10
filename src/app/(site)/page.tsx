import type { Metadata } from "next";
import Link from "next/link";
import { signInMandatory } from "@/lib/access";
import { DESCRIPTION, SITE_NAME, siteUrl, TAGLINE, TOOLS } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME}: ${TAGLINE}` },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
};

const FAQ = [
  {
    q: "Do you store my code or files?",
    a: "Not unless you ask us to. Project to Script, Format Convert, PNG / SVG Convert and the JavaScript, TypeScript and Python runners work entirely in your browser. If you choose Upload, the files are kept in your private space until you download them on another device, then deleted. Anything you do not download is deleted after 72 hours.",
  },
  {
    q: "Why would I need an account?",
    a: signInMandatory()
      ? "Everything on Code Hub needs a free account (an email address and a password). It lets us keep your uploads private and apply fair-use limits to each person. The browser tools still run on your device: your files are not sent to us."
      : "Two features run on our servers and cost money to run: cloud upload and running languages other than JavaScript, TypeScript and Python. An account lets us keep your uploads private and apply fair-use limits to each person. Everything else works without one.",
  },
  {
    q: "Which sign-in methods do you support?",
    a: "Email and password. Passwords are stored only as a salted hash, never in plain text.",
  },
  {
    q: "Does the script from Project to Script need anything installed?",
    a: "The Node version needs Node.js. The Bash version runs on macOS, Linux and Git Bash. The PowerShell version runs on Windows. Each one checks every file with SHA-256 after writing it.",
  },
];

function Badge({ account }: { account: boolean }) {
  return account ? (
    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-950 dark:text-violet-300">Account</span>
  ) : (
    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">In your browser</span>
  );
}

export default function LandingPage() {
  const base = siteUrl().origin;
  // One entry for the site and one for the app, so search engines know what this is.
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: base },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url: base,
      description: DESCRIPTION,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any (web browser)",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(127_127_127/0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgb(127_127_127/0.07)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 size-[560px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-gradient-to-br from-blue-600/20 to-violet-600/20 blur-3xl"
        />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">{TAGLINE}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
            Pack a project into one script, run code, and convert formats and images. Files stay on your
            device unless you choose to upload them.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/project" className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white shadow-sm hover:bg-blue-500">
              Open the tools
            </Link>
            <a
              href="#privacy"
              className="rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
            >
              How your files are handled
            </a>
          </div>
          <p className="mt-4 text-sm text-zinc-500">{signInMandatory() ? "Create a free account with your email to use the tools." : "No account needed for the browser tools."}</p>
        </div>
      </section>

      <section id="tools" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">What you can do</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <li key={tool.href}>
              <Link
                href={tool.href}
                className="card flex h-full flex-col transition hover:border-blue-400 hover:shadow-md dark:hover:border-blue-500/60"
              >
                <span className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">{tool.title}</h3>
                  <Badge account={tool.runs === "account"} />
                </span>
                <span className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{tool.summary}</span>
                {tool.note && <span className="mt-3 text-xs text-zinc-500">{tool.note}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="privacy" className="scroll-mt-20 border-y border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-[#0c0c0e]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight">Your files stay yours</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <div>
              <h3 className="font-semibold">In your browser by default</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Folders, images and converter input are read and processed on your device. They are not sent to us.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">Private, short-lived uploads</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                An upload belongs to your account only. It is checked with SHA-256 on download, then deleted. If nobody downloads
                it, it is deleted after 72 hours.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">Server runs only when you choose</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Running a language other than JavaScript, TypeScript or Python sends that code to a code-execution server. We do not keep it.
              </p>
            </div>
          </div>
          <p className="mt-8 text-sm text-zinc-600 dark:text-zinc-400">
            The details are in the{" "}
            <Link href="/privacy" className="text-blue-600 underline-offset-2 hover:underline dark:text-blue-400">
              privacy policy
            </Link>
            .
          </p>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
        <div className="mt-6 divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {q}
                <span aria-hidden className="text-zinc-400 transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-20 text-center sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">Start with a folder</h2>
        <p className="mx-auto mt-2 max-w-xl text-zinc-600 dark:text-zinc-400">Drop a project into Project to Script and get one file you can run anywhere.</p>
        <Link href="/project" className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white shadow-sm hover:bg-blue-500">
          Open the tools
        </Link>
      </section>
    </>
  );
}
