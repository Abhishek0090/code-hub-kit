import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import InstallButton from "@/components/InstallButton";
import HeaderAuth from "./HeaderAuth";

export function Logo({ size = "sm" }: { size?: "sm" | "lg" }) {
  return (
    <span
      aria-hidden
      className={`grid place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 font-bold text-white ${
        size === "lg" ? "size-12 text-lg" : "size-8 text-sm"
      }`}
    >
      {"{ }"}
    </span>
  );
}

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-white/80 backdrop-blur dark:border-zinc-800/70 dark:bg-[#09090b]/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold">
          <Logo />
          {SITE_NAME}
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-1 sm:gap-2">
          <InstallButton variant="header" />
          <HeaderAuth />
        </nav>
      </div>
    </header>
  );
}
