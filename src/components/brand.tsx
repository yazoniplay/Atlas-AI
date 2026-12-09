import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** Atlas mark: a globe reduced to its horizon and one meridian. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("size-6", className)}
    >
      <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2.75 12h18.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M12 2.75c2.6 2.5 3.9 5.6 3.9 9.25S14.6 18.75 12 21.25"
        stroke="var(--accent)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Wordmark({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2 text-fg", className)}
      aria-label={`${siteConfig.name} home`}
    >
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight">{siteConfig.name}</span>
    </Link>
  );
}
