import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Command, Layers3, LockKeyhole, Sparkles, Zap } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { MODELS, MODEL_ORDER } from "@/config/models";
import { PLANS, PLAN_ORDER } from "@/config/plans";

const features = [
  { icon: Sparkles, title: "Four models. One workspace.", copy: "Move from quick everyday answers to flagship reasoning without leaving your conversation." },
  { icon: Layers3, title: "Your work, kept in context.", copy: "A focused chat workspace with conversation history and room for the tools coming next." },
  { icon: LockKeyhole, title: "Private by design.", copy: "Your conversations belong to your account. Keys and model requests stay on the server." },
];

export default function HomePage() {
  return (
    <main className="min-h-dvh overflow-hidden">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Wordmark />
        <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
          <Link href="#models" className="transition-colors hover:text-fg">Models</Link>
          <Link href="#features" className="transition-colors hover:text-fg">Why Atlas</Link>
          <Link href="/pricing" className="transition-colors hover:text-fg">Pricing</Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="hidden rounded-full px-4 py-2 text-sm text-muted transition hover:text-fg sm:inline-flex">Sign in</Link>
          <Link href="/login?mode=signup" className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-accent-fg transition hover:brightness-110">
            Get started <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.08fr_.92fr] lg:gap-10 lg:pb-32 lg:pt-28">
        <div className="pointer-events-none absolute -left-48 top-0 size-[32rem] rounded-full bg-accent/10 blur-[120px]" />
        <div className="relative z-10">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1.5 text-xs text-muted shadow-pop">
            <span className="size-1.5 rounded-full bg-success" />
            A clearer way to think with AI
          </div>
          <h1 className="max-w-3xl font-display text-[4rem] leading-[.94] tracking-[-.045em] sm:text-7xl lg:text-[5.7rem]">
            Think further.
            <br />
            <span className="italic text-accent">Go beyond.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-muted sm:text-lg">
            Four carefully chosen AI models. One thoughtful workspace. Atlas helps you move from a first question to your next big idea.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/login?mode=signup" className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-accent-fg transition hover:brightness-110">
              Start using Atlas <ArrowRight className="size-4" />
            </Link>
            <Link href="/pricing" className="rounded-full border border-line-strong px-6 py-3.5 text-sm font-medium text-fg transition hover:bg-hover">
              Explore plans
            </Link>
          </div>
          <div className="mt-10 flex items-center gap-5 text-xs text-subtle">
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-success" /> Start free</span>
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-success" /> Switch models anytime</span>
            <span className="hidden items-center gap-1.5 sm:inline-flex"><Check className="size-3.5 text-success" /> No API keys required</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[34rem] lg:ml-auto">
          <div className="absolute -inset-8 rounded-[2.5rem] bg-accent/10 blur-3xl" />
          <div className="relative overflow-hidden rounded-[1.8rem] border border-line-strong bg-surface/95 shadow-pop backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="grid size-8 place-items-center rounded-xl bg-accent-soft text-accent"><Command className="size-4" /></div>
                <div>
                  <p className="text-sm font-semibold">A new conversation</p>
                  <p className="text-[11px] text-subtle">Atlas AI workspace</p>
                </div>
              </div>
              <span className="rounded-full border border-line px-2.5 py-1 text-[10px] text-muted">ZEUS · FREE</span>
            </div>
            <div className="min-h-[18rem] px-5 py-7 sm:px-7">
              <div className="mb-6 flex items-start gap-3">
                <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Sparkles className="size-4" /></div>
                <div>
                  <p className="mb-1 text-xs font-medium text-muted">Atlas</p>
                  <p className="max-w-sm text-sm leading-7 text-fg">Hey. What are you working through today? We can break down a difficult idea, map out a project, or start with a blank page.</p>
                </div>
              </div>
              <div className="ml-auto max-w-[82%] rounded-2xl rounded-br-md border border-line bg-raised px-4 py-3 text-sm leading-6">
                Help me turn a rough idea into a clear plan.
              </div>
              <div className="mt-6 flex items-start gap-3">
                <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Sparkles className="size-4" /></div>
                <div className="pt-1">
                  <div className="mb-2 flex gap-1"><span className="size-1.5 animate-pulse rounded-full bg-accent" /><span className="size-1.5 animate-pulse rounded-full bg-accent [animation-delay:150ms]" /><span className="size-1.5 animate-pulse rounded-full bg-accent [animation-delay:300ms]" /></div>
                  <p className="text-xs text-subtle">Thinking through the next steps…</p>
                </div>
              </div>
            </div>
            <div className="border-t border-line p-4">
              <div className="flex items-center gap-3 rounded-2xl border border-line-strong bg-raised px-4 py-3">
                <span className="flex-1 text-sm text-subtle">Message Atlas…</span>
                <div className="grid size-8 place-items-center rounded-xl bg-accent text-accent-fg"><ArrowUpRight className="size-4" /></div>
              </div>
              <div className="mt-2 flex justify-between px-1 text-[10px] text-subtle"><span>Choose your model</span><span>Private workspace</span></div>
            </div>
          </div>
          <div className="absolute -right-4 -top-5 hidden items-center gap-2 rounded-xl border border-line bg-raised px-3 py-2 text-xs shadow-pop sm:flex">
            <Zap className="size-3.5 text-accent" /> Built for momentum
          </div>
        </div>
      </section>

      <section id="models" className="border-y border-line bg-surface/50">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-accent">The model lineup</p>
              <h2 className="mt-3 font-display text-4xl tracking-tight sm:text-5xl">The right mind for the task.</h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-muted">Start with the free models and unlock more capability as your work grows. Your model choice is always visible.</p>
          </div>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MODEL_ORDER.map((id) => {
              const model = MODELS[id];
              const paid = id === "prime" || id === "titan";
              return (
                <div key={id} className="rounded-2xl border border-line bg-raised p-5 transition hover:-translate-y-1 hover:border-line-strong">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-semibold">{model.name}</span>
                    <span className="rounded-full border border-line px-2 py-1 text-[10px] uppercase tracking-wider text-muted">{paid ? "Paid" : "Free"}</span>
                  </div>
                  <p className="mt-2 text-xs font-medium text-accent">{model.tagline}</p>
                  <p className="mt-4 min-h-16 text-sm leading-6 text-muted">{model.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-accent">A workspace, not a maze</p>
          <h2 className="mt-3 font-display text-4xl tracking-tight sm:text-5xl">Less interface. More thinking.</h2>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {features.map(({ icon: Icon, title, copy }, index) => (
            <article key={title} className="rounded-2xl border border-line bg-surface p-6 sm:p-7">
              <div className="grid size-11 place-items-center rounded-2xl bg-accent-soft text-accent"><Icon className="size-5" /></div>
              <p className="mt-7 text-xs text-subtle">0{index + 1}</p>
              <h3 className="mt-2 text-lg font-semibold tracking-tight">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted">{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface/55">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-5 py-16 sm:px-8 lg:flex-row lg:items-end lg:py-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-accent">Simple plans</p>
            <h2 className="mt-3 font-display text-4xl tracking-tight sm:text-5xl">Start free. Scale when ready.</h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-muted">A plan for every stage, from your first question to a team-wide workspace.</p>
          </div>
          <Link href="/pricing" className="inline-flex w-fit items-center gap-2 rounded-full border border-line-strong px-5 py-3 text-sm font-medium transition hover:bg-hover">Compare all plans <ArrowUpRight className="size-4" /></Link>
          <div className="grid w-full gap-3 sm:grid-cols-2 lg:max-w-[34rem]">
            {PLAN_ORDER.slice(0, 2).map((id) => {
              const plan = PLANS[id];
              return <div key={id} className="rounded-2xl border border-line bg-raised p-5"><p className="text-sm font-semibold">{plan.name}</p><p className="mt-2 text-2xl font-semibold">{plan.monthlyPriceUsd === 0 ? "Free" : "$" + plan.monthlyPriceUsd}<span className="text-xs font-normal text-subtle">{plan.monthlyPriceUsd ? " / month" : ""}</span></p><p className="mt-2 text-xs text-muted">{plan.summary}</p></div>;
            })}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Wordmark />
        <p>© {new Date().getFullYear()} OpenMinde AI. Atlas AI, made to think further.</p>
        <Link href="/pricing" className="hover:text-fg">Plans & pricing</Link>
      </footer>
    </main>
  );
}
