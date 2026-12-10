import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** Shared Atlas symbol used across the marketing site and chat workspace. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-6", className)}
    >
      <path
        d="M16 3.5 3.5 29h5.7L16 14.2 22.8 29h5.7L16 3.5Z"
        fill="currentColor"
      />
      <path
        d="M10.4 21.1h11.2l-2.1-4.4h-7l-2.1 4.4Z"
        fill="var(--bg, #fff)"
      />
      <path
        d="M25.8 3.2v5.2M23.2 5.8h5.2"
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
      className={cn("inline-flex items-center gap-2 rounded-md text-fg", className)}
      aria-label={`${siteConfig.name} home`}
    >
      <LogoMark className="size-[22px]" />
      <span className="text-[15px] font-semibold tracking-[-0.02em]">{siteConfig.name}</span>
    </Link>
  );
}
