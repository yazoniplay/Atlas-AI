import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Atlas mark: a peak whose crossbar is the one cobalt stroke. Drawn on a
 * 24px grid with a 1.75px stroke so it stays crisp from 16px to 32px.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("size-6", className)}>
      <path
        d="M4 20 11.55 4.4a.5.5 0 0 1 .9 0L20 20"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M7.4 13.5h9.2" stroke="var(--accent)" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2 rounded-md text-fg", className)}
      aria-label={`${siteConfig.name} home`}
    >
      <LogoMark className="size-[22px]" />
      <span className="text-[15px] font-semibold tracking-[-0.02em]">{siteConfig.name}</span>
    </Link>
  );
}
