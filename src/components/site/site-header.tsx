import Link from "next/link";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonClasses } from "@/components/ui/button";

const NAV = [
  { href: "/#models", label: "Models" },
  { href: "/pricing", label: "Pricing" },
];

/** Header for the marketing pages (landing, pricing). */
export function SiteHeader() {
  return (
    <header className="atlas-glass-header sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md supports-[backdrop-filter]:bg-bg/70">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center gap-6 px-5 sm:px-8">
        <Wordmark />
        <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-2.5 py-1.5 text-[14px] text-muted transition-colors hover:text-fg"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          <Link
            href="/login"
            className="rounded-md px-2.5 py-1.5 text-[14px] text-muted transition-colors hover:text-fg"
          >
            Sign in
          </Link>
          <Link href="/login?mode=signup" className={buttonClasses("primary", "sm", "ml-1")}>
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}
