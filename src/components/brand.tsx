import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** Atlas wordmark glyph: a simple route/peak mark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("size-6", className)}
    >
      <path
        d="M4.25 19 11.6 4.5a.45.45 0 0 1 .8 0L19.75 19"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.3 13.1h9.4"
        stroke="var(--accent)"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Wordmark({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 text-fg", className)}
      aria-label={siteConfig.name + " home"}
    >
      <span className="grid size-7 place-items-center rounded-lg border border-line bg-raised text-accent">
        <LogoMark className="size-[17px]" />
      </span>
      <span className="text-[14px] font-semibold tracking-[-.025em]">{siteConfig.name}</span>
    </Link>
  );
}
