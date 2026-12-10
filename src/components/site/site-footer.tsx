import Link from "next/link";
import { LogoMark } from "@/components/brand";
import { siteConfig } from "@/config/site";

/** Footer for the marketing pages. Carries the "by OpenMinde AI" credit. */
export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-4 px-5 py-8 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="flex items-center gap-2">
          <LogoMark className="size-4 text-fg" />
          <span>
            <span className="font-medium text-fg">{siteConfig.name}</span> by {siteConfig.company}
          </span>
        </p>
        <nav aria-label="Footer" className="flex gap-5">
          <Link href="/#models" className="hover:text-fg">Models</Link>
          <Link href="/pricing" className="hover:text-fg">Pricing</Link>
          <Link href="/login" className="hover:text-fg">Sign in</Link>
          <a href={`mailto:${siteConfig.salesEmail}`} className="hover:text-fg">Contact</a>
        </nav>
      </div>
    </footer>
  );
}
