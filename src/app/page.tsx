import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronRight, LockKeyhole, MessageSquare, Sparkles } from "lucide-react";
import { Wordmark, LogoMark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { MODELS, MODEL_ORDER } from "@/config/models";
import { PLAN_ORDER, PLANS } from "@/config/plans";

const capabilities = [
  {
    title: "Work through the hard part",
    copy: "Use a conversation to understand a subject, test an idea, or make a decision. Keep the thread as the work develops.",
    icon: MessageSquare,
  },
  {
    title: "Choose the right model",
    copy: "Move between four models from one picker. Your plan determines which ones are available.",
    icon: Sparkles,
  },
  {
    title: "Your history stays yours",
    copy: "Conversations are tied to your account, with access checks on the server and row-level security in the database.",
    icon: LockKeyhole,
  },
];

export default function HomePage() {
  return (
    <main className="min-h-dvh overflow-hidden">
      <header className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between border-b border-line px-5 sm:px-8">
        <Wordmark />
        <nav className="hidden items-center gap-8 text-[12px] text-muted md:flex">
          <Link href="#models" className="transition hover:text-fg">Models</Link>
          <Link href="#workspace" className="transition hover:text-fg">Workspace</Link>
          <Link href="/pricing" className="transition hover:text-fg">Pricing</Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="hidden rounded-lg px-3 py-2 text-[12px] text-muted transition hover:bg-hover hover:text-fg sm:inline-flex">Sign in</Link>
          <Link href="/login?mode=signup" className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-3.5 text-[12px] font-semibold text-accent-fg transition hover:brightness-110">
            Get started <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1160px] items-center gap-12 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[.9fr_1.1fr] lg:gap-16 lg:pb-28 lg:pt-28">
        <div className="max-w-[510px]">
          <div className="mb-7 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.17em] text-accent">
            <span className="h-px w-7 bg-accent" />
            AI, without the noise
          </div>
          <h1 className="text-[46px] font-semibold leading-[1.04] tracking-[-.055em] sm:text-[62px]">
            One place to think, write, and build.
          </h1>
          <p className="mt-6 max-w-[430px] text-[14px] leading-7 text-muted">
            Atlas brings four AI models into a focused workspace. Start with a question. Keep going until the work is clear.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/login?mode=signup" className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-[12px] font-semibold text-accent-fg transition hover:brightness-110">
              Open Atlas <ArrowRight className="size-4" />
            </Link>
            <Link href="/pricing" className="inline-flex h-11 items-center gap-2 rounded-lg border border-line-strong px-5 text-[12px] font-medium transition hover:bg-hover">
              See plans <ChevronRight className="size-3.5" />
            </Link>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-5 gap-y-2 text-[10px] text-subtle">
            <span className="inline-flex items-center gap-1.5"><Check className="size-3 text-accent" /> Free plan available</span>
            <span className="inline-flex items-center gap-1.5"><Check className="size-3 text-accent" /> No API key needed</span>
          </div>
        </div>

        <div className="min-w-0">
          <div className="overflow-hidden rounded-xl border border-line-strong bg-surface">
            <div className="flex h-12 items-center justify-between border-b border-line px-4 sm:px-5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-6 place-items-center rounded-md bg-accent-soft text-accent"><LogoMark className="size-4" /></span>
                <span className="text-[12px] font-medium">New conversation</span>
              </div>
              <span className="rounded border border-line px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-subtle">Zeus · Free</span>
            </div>
            <div className="min-h-[300px] space-y-7 px-5 py-7 sm:px-8 sm:py-9">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-accent-soft text-accent"><LogoMark className="size-3.5" /></span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-muted">Atlas</p>
                  <p className="mt-2 max-w-[420px] text-[13px] leading-7">
                    What are you trying to get done? We can map out the problem, look at the options, and work through the details together.
                  </p>
                </div>
              </div>
              <div className="ml-auto max-w-[78%] rounded-xl border border-line bg-raised px-4 py-3 text-[12px] leading-6">
                I have an idea for a small app. Help me figure out what to build first.
              </div>
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-accent-soft text-accent"><LogoMark className="size-3.5" /></span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-muted">Atlas</p>
                  <div className="mt-2 space-y-2 text-[12px] leading-6 text-muted">
                    <p>Start with the problem, not the feature list. A useful first version should do one thing well.</p>
                    <p className="text-fg">Let’s make the first decision: who is it for, and what should it help them finish?</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="border-t border-line p-3">
              <div className="flex h-11 items-center gap-3 rounded-lg border border-line-strong bg-bg px-3.5">
                <span className="flex-1 text-[12px] text-subtle">Message Atlas…</span>
                <span className="grid size-7 place-items-center rounded-md bg-accent text-accent-fg"><ArrowUpRight className="size-4" /></span>
              </div>
              <p className="mt-2 px-1 text-[9px] text-subtle">A simple workspace for longer thoughts.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="models" className="border-y border-line bg-surface/65">
        <div className="mx-auto max-w-[1160px] px-5 py-8 sm:px-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-subtle">Four models in one place</p>
            <Link href="/pricing" className="text-[11px] text-accent transition hover:underline">Compare plans</Link>
          </div>
          <div className="grid grid-cols-2 gap-y-5 sm:grid-cols-4 sm:gap-0">
            {MODEL_ORDER.map((id, index) => {
              const model = MODELS[id];
              return (
                <div key={id} className={"min-w-0 sm:px-5 " + (index > 0 ? "sm:border-l sm:border-line" : "sm:pl-0")}>
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold tracking-tight">{model.name}</span>
                    <span className="rounded border border-line px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-subtle">
                      {id === "prime" || id === "titan" ? "Paid" : "Free"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted">{model.tagline}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="workspace" className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-[620px]">
          <p className="text-[10px] font-semibold uppercase tracking-[.17em] text-accent">The workspace</p>
          <h2 className="mt-4 text-[34px] font-semibold leading-tight tracking-[-.045em] sm:text-[44px]">
            Built around the conversation.
          </h2>
          <p className="mt-4 max-w-[500px] text-[13px] leading-7 text-muted">
            Not a wall of widgets. Just the tools you need to keep a thought moving.
          </p>
        </div>
        <div className="mt-12 grid gap-0 border-y border-line md:grid-cols-3">
          {capabilities.map(({ title, copy, icon: Icon }, index) => (
            <article key={title} className={"py-7 md:pr-7 " + (index > 0 ? "border-t border-line md:border-l md:border-t-0 md:pl-7" : "")}>
              <Icon className="size-4 text-accent" />
              <h3 className="mt-5 text-[15px] font-semibold tracking-tight">{title}</h3>
              <p className="mt-3 max-w-[300px] text-[12px] leading-6 text-muted">{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface/65">
        <div className="mx-auto flex max-w-[1160px] flex-col gap-8 px-5 py-16 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:py-20">
          <div className="max-w-[620px]">
            <p className="text-[10px] font-semibold uppercase tracking-[.17em] text-accent">Plans</p>
            <h2 className="mt-4 text-[34px] font-semibold leading-tight tracking-[-.045em] sm:text-[42px]">
              Start with what you need.
            </h2>
            <p className="mt-4 text-[13px] leading-7 text-muted">
              The free plan covers everyday chats. Upgrade when you need more models, more capacity, or connected work.
            </p>
          </div>
          <div className="w-full max-w-[360px] border-y border-line">
            {PLAN_ORDER.slice(0, 3).map((id) => {
              const plan = PLANS[id];
              return (
                <div key={id} className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-0">
                  <div>
                    <p className="text-[12px] font-medium">{plan.name}</p>
                    <p className="mt-1 text-[10px] text-subtle">{plan.summary}</p>
                  </div>
                  <p className="shrink-0 text-[14px] font-semibold tabular-nums">
                    {plan.monthlyPriceUsd === 0 ? "Free" : "$" + plan.monthlyPriceUsd}
                    {plan.monthlyPriceUsd ? <span className="ml-1 text-[9px] font-normal text-subtle">/ mo</span> : null}
                  </p>
                </div>
              );
            })}
            <Link href="/pricing" className="flex items-center justify-between py-3 text-[11px] font-medium text-accent hover:underline">
              All plans and details <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1160px] flex-col gap-4 px-5 py-7 text-[10px] text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Wordmark />
        <p>© 2026 OpenMinde AI · Atlas AI</p>
        <Link href="/pricing" className="hover:text-fg">Plans & pricing</Link>
      </footer>
    </main>
  );
}
