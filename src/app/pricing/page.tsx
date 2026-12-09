import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { PLAN_ORDER, PLANS } from "@/config/plans";

export const metadata: Metadata = { title: "Plans & pricing" };

export default function PricingPage() {
  return (
    <main className="min-h-dvh">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Wordmark />
        <div className="flex items-center gap-2"><ThemeToggle /><Link href="/" className="rounded-full px-3 py-2 text-sm text-muted hover:text-fg">Home</Link><Link href="/login" className="rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-accent-fg">Sign in</Link></div>
      </header>
      <section className="mx-auto max-w-7xl px-5 pb-20 pt-14 sm:px-8 sm:pt-20">
        <Link href="/" className="inline-flex items-center gap-2 text-xs text-muted hover:text-fg"><ArrowLeft className="size-3.5" /> Back to Atlas</Link>
        <div className="mx-auto mt-8 max-w-2xl text-center">
          <div className="mx-auto grid size-11 place-items-center rounded-2xl bg-accent-soft text-accent"><Sparkles className="size-5" /></div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[.2em] text-accent">Plans & pricing</p>
          <h1 className="mt-3 font-display text-5xl tracking-tight sm:text-6xl">Room to think bigger.</h1>
          <p className="mt-5 text-sm leading-7 text-muted sm:text-base">Start with Atlas for free. Upgrade when you need more models, more capacity, or a more connected workspace.</p>
        </div>
        <div className="mt-14 grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {PLAN_ORDER.map((id) => {
            const plan = PLANS[id];
            const featured = id === "insight";
            return (
              <article key={id} className={"relative flex flex-col rounded-2xl border p-5 " + (featured ? "border-accent/60 bg-accent-soft shadow-pop" : "border-line bg-surface")}>
                {featured && <span className="absolute -top-3 left-5 rounded-full bg-accent px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-accent-fg">Most popular</span>}
                <div className="pt-1">
                  <h2 className="text-base font-semibold">{plan.name}</h2>
                  <p className="mt-2 min-h-10 text-xs leading-5 text-muted">{plan.summary}</p>
                  <div className="mt-6">
                    {plan.monthlyPriceUsd === null ? <span className="text-2xl font-semibold">Custom</span> : <><span className="text-3xl font-semibold tracking-tight">{plan.monthlyPriceUsd === 0 ? "$0" : "$" + plan.monthlyPriceUsd}</span>{plan.monthlyPriceUsd > 0 && <span className="text-xs text-subtle"> / month</span>}</>}
                  </div>
                  <p className="mt-1 text-[10px] text-subtle">{plan.monthlyPriceUsd === 0 ? "No card required" : plan.monthlyPriceUsd === null ? "Talk to our team" : "Placeholder price · USD"}</p>
                </div>
                <Link href={id === "enterprise" ? "mailto:sales@openminde.ai" : "/login?mode=signup"} className={"mt-6 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition " + (featured ? "bg-accent text-accent-fg hover:brightness-110" : "border border-line-strong hover:bg-hover")}>
                  {id === "enterprise" ? "Contact sales" : id === "free" ? "Start for free" : "Get started"} <ArrowUpRight className="size-3.5" />
                </Link>
                <div className="my-5 h-px bg-line" />
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Included</p>
                <ul className="mt-3 flex-1 space-y-3">
                  {plan.highlights.map((item) => <li key={item} className="flex gap-2 text-xs leading-5 text-muted"><Check className="mt-0.5 size-3.5 shrink-0 text-success" />{item}</li>)}
                </ul>
                <p className="mt-5 text-[10px] leading-5 text-subtle">{plan.limits.dailyMessages.toLocaleString()} messages / day · {plan.models.length} models</p>
              </article>
            );
          })}
        </div>
        <p className="mt-8 text-center text-xs text-subtle">Prices are placeholders and can be changed in src/config/plans.ts. Paid checkout is part of the billing milestone; no payment is collected yet.</p>
      </section>
      <footer className="border-t border-line px-5 py-7 text-center text-xs text-subtle">Atlas AI · by OpenMinde AI</footer>
    </main>
  );
}
