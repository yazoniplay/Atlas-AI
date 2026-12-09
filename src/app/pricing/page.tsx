import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import type { Metadata } from "next";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { PLAN_ORDER, PLANS } from "@/config/plans";

export const metadata: Metadata = { title: "Plans & pricing" };

export default function PricingPage() {
  return (
    <main className="min-h-dvh">
      <header className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between border-b border-line px-5 sm:px-8">
        <Wordmark />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/" className="rounded-lg px-3 py-2 text-[12px] text-muted hover:bg-hover hover:text-fg">Home</Link>
          <Link href="/login" className="inline-flex h-9 items-center rounded-lg bg-accent px-3.5 text-[12px] font-semibold text-accent-fg">Sign in</Link>
        </div>
      </header>

      <section className="mx-auto max-w-[900px] px-5 pb-24 pt-16 sm:px-8 sm:pt-24">
        <Link href="/" className="inline-flex items-center gap-2 text-[11px] text-muted hover:text-fg">
          <ArrowLeft className="size-3.5" /> Back to Atlas
        </Link>
        <div className="mt-10 max-w-[640px]">
          <p className="text-[10px] font-semibold uppercase tracking-[.17em] text-accent">Plans & pricing</p>
          <h1 className="mt-4 text-[42px] font-semibold leading-[1.05] tracking-[-.05em] sm:text-[56px]">
            Choose your room to work.
          </h1>
          <p className="mt-5 max-w-[520px] text-[13px] leading-7 text-muted">
            Every plan includes the same focused Atlas workspace. The difference is model access, capacity, and the tools you can use.
          </p>
        </div>

        <div className="mt-14 border-y border-line">
          {PLAN_ORDER.map((id) => {
            const plan = PLANS[id];
            const featured = id === "insight";
            return (
              <article key={id} className={"grid gap-5 border-b border-line py-7 last:border-0 sm:grid-cols-[1fr_180px] sm:gap-10 " + (featured ? "bg-accent-soft/40 px-4 sm:px-5" : "")}>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-[17px] font-semibold tracking-tight">{plan.name}</h2>
                    {featured && <span className="rounded border border-accent/35 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-accent">Most popular</span>}
                  </div>
                  <p className="mt-1.5 text-[12px] text-muted">{plan.summary}</p>
                  <ul className="mt-5 grid gap-x-5 gap-y-2 sm:grid-cols-2">
                    {plan.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-[11px] leading-5 text-muted">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-accent" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-row items-center justify-between gap-4 sm:flex-col sm:items-stretch sm:justify-center">
                  <div>
                    <p className="text-[26px] font-semibold tracking-tight tabular-nums">
                      {plan.monthlyPriceUsd === null ? "Custom" : plan.monthlyPriceUsd === 0 ? "$0" : "$" + plan.monthlyPriceUsd}
                    </p>
                    <p className="mt-0.5 text-[10px] text-subtle">
                      {plan.monthlyPriceUsd === 0 ? "No card required" : plan.monthlyPriceUsd === null ? "Contact sales" : "USD · monthly placeholder"}
                    </p>
                  </div>
                  <Link
                    href={id === "enterprise" ? "mailto:sales@openminde.ai" : "/login?mode=signup"}
                    className={"inline-flex h-9 items-center justify-center gap-2 rounded-lg px-3 text-[11px] font-semibold transition " + (featured ? "bg-accent text-accent-fg hover:brightness-110" : "border border-line-strong hover:bg-hover")}
                  >
                    {id === "enterprise" ? "Contact sales" : id === "free" ? "Start free" : "Get started"}
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-6 text-[10px] leading-5 text-subtle">
          Prices are placeholders and can be changed in src/config/plans.ts. Stripe checkout is not enabled yet.
        </p>
      </section>

      <footer className="border-t border-line px-5 py-7 text-center text-[10px] text-subtle">
        Atlas AI · by OpenMinde AI
      </footer>
    </main>
  );
}
