import Link from "next/link";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { WorkspaceDemo } from "@/components/landing/workspace-demo";
import { buttonClasses } from "@/components/ui/button";
import { MODELS, MODEL_ORDER, type ModelId } from "@/config/models";
import { PLANS, PLAN_ORDER, cheapestPlanFor } from "@/config/plans";
import { formatTokens, formatPrice } from "@/lib/format";

/** User-facing guidance for each model. Kept here, not in model config, so it reads as advice. */
const MODEL_GUIDE: Record<ModelId, { bestFor: string; style: string }> = {
  prime: {
    bestFor: "Hard problems: system design, tricky code, multi-step analysis.",
    style: "Thorough. Explains its reasoning and flags edge cases.",
  },
  titan: {
    bestFor: "Everyday work: research, long-form writing, reviews.",
    style: "Complete answers with the context you need.",
  },
  zeus: {
    bestFor: "Brainstorming, drafts and quick problem-solving.",
    style: "Fast and to the point.",
  },
  poseidon: {
    bestFor: "Short questions, summaries and lookups.",
    style: "The shortest useful answer.",
  },
};

const FEATURES = [
  {
    title: "Switch models mid-conversation",
    body: "Start with Zeus and hand the hard part to Prime. The new model sees the whole conversation.",
  },
  {
    title: "Replies stream as they're written",
    body: "Start reading straight away, and stop a reply whenever you have what you need.",
  },
  {
    title: "Code you can use straight away",
    body: "Syntax highlighting, the language on every block, and copy with one click.",
  },
  {
    title: "Your history on every device",
    body: "Conversations are saved to your account. Search, rename or delete them from the sidebar.",
  },
  {
    title: "Usage you can see",
    body: "A meter shows how much of your five-hour allowance is left, before you run out.",
  },
  {
    title: "Light or dark",
    body: "Atlas follows your device's appearance, or you can choose one.",
  },
];

function availability(id: ModelId) {
  const plan = cheapestPlanFor(id);
  return plan.id === "free" ? "Every plan, including Free" : `${plan.name} and up`;
}

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="atlas-motion-page">
        {/* Hero: copy, then the product itself */}
        <section className="mx-auto max-w-[1120px] px-5 pb-20 pt-14 sm:px-8 sm:pb-28 sm:pt-20 atlas-stagger">
          <div className="max-w-[640px]">
            <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[58px]">
              Four models.
              <br />
              One place to think.
            </h1>
            <p className="mt-5 max-w-[540px] text-[17px] leading-[1.6] text-muted">
              Atlas puts Prime, Titan, Zeus and Poseidon in one chat. Give each question the depth it
              needs, and switch models without losing the thread.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/login?mode=signup" className={buttonClasses("primary", "lg")}>
                Start free
              </Link>
              <Link href="/pricing" className={buttonClasses("secondary", "lg")}>
                See plans
              </Link>
            </div>
            <p className="mt-4 text-[13px] text-subtle">Zeus and Poseidon are free. No card needed.</p>
          </div>

          <div className="mt-14 sm:mt-16">
            <WorkspaceDemo />
          </div>
        </section>

        {/* Model lineup */}
        <section id="models" className="scroll-mt-14 border-t border-line atlas-motion-page">
          <div className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8 sm:py-24">
            <div>
              <h2 className="text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[36px]">
                Pick the model for the job.
              </h2>
              <p className="mt-3 max-w-[560px] text-[16px] leading-[1.65] text-muted">
                Every model shares the same workspace and history. They differ in how deeply they think
                and how long they take to answer.
              </p>
            </div>

            {/* Phones: one block per model */}
            <ul className="mt-10 border-t border-line-strong md:hidden">
              {MODEL_ORDER.map((id) => (
                <li key={id} className="border-b border-line py-5">
                  <p className="text-[17px] font-semibold tracking-[-0.01em]">{MODELS[id].name}</p>
                  <p className="mt-1.5 text-[15px] leading-[1.55]">{MODEL_GUIDE[id].bestFor}</p>
                  <p className="mt-1 text-[14px] leading-[1.55] text-muted">{MODEL_GUIDE[id].style}</p>
                  <p className="mt-2 text-[13px] text-subtle">{availability(id)}</p>
                </li>
              ))}
            </ul>

            <div className="mt-12 hidden md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-line-strong text-[13px] text-subtle">
                    <th scope="col" className="w-[16%] pb-3 pr-6 font-medium">Model</th>
                    <th scope="col" className="w-[34%] pb-3 pr-6 font-medium">Best for</th>
                    <th scope="col" className="w-[28%] pb-3 pr-6 font-medium">Answers</th>
                    <th scope="col" className="pb-3 font-medium">Available on</th>
                  </tr>
                </thead>
                <tbody>
                  {MODEL_ORDER.map((id) => (
                    <tr key={id} className="border-b border-line align-top">
                      <th scope="row" className="py-5 pr-6">
                        <span className="text-[17px] font-semibold tracking-[-0.01em]">{MODELS[id].name}</span>
                      </th>
                      <td className="py-5 pr-6 text-[15px] leading-[1.55]">{MODEL_GUIDE[id].bestFor}</td>
                      <td className="py-5 pr-6 text-[15px] leading-[1.55] text-muted">{MODEL_GUIDE[id].style}</td>
                      <td className="py-5 text-[15px] leading-[1.55] text-muted">{availability(id)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Workspace */}
        <section className="border-t border-line bg-surface atlas-motion-page">
          <div className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8 sm:py-24">
            <h2 className="max-w-[560px] text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[36px]">
              Built for long working sessions.
            </h2>
            <dl className="mt-12 grid gap-x-16 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 atlas-stagger">
              {FEATURES.map((feature) => (
                <div key={feature.title} className="border-t border-line-strong pt-5">
                  <dt className="text-[16px] font-semibold tracking-[-0.01em]">{feature.title}</dt>
                  <dd className="mt-2 text-[15px] leading-[1.6] text-muted">{feature.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Plans */}
        <section className="border-t border-line atlas-motion-page">
          <div className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8 sm:py-24">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 className="text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[36px]">
                  Start free. Upgrade when you need more.
                </h2>
                <p className="mt-3 max-w-[520px] text-[16px] leading-[1.65] text-muted">
                  Paid plans add stronger models and more room per five-hour window.
                </p>
              </div>
              <Link href="/pricing" className={buttonClasses("secondary", "md")}>
                Compare all plans
              </Link>
            </div>

            {/* Phones: one row per plan */}
            <ul className="mt-10 border-t border-line-strong md:hidden">
              {PLAN_ORDER.map((id) => {
                const plan = PLANS[id];
                return (
                  <li key={id} className="border-b border-line py-4">
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="text-[15px] font-semibold">{plan.name}</p>
                      <p className="text-[15px] tabular-nums">{formatPrice(plan.monthlyPriceUsd)}</p>
                    </div>
                    <p className="mt-1 text-[14px] text-muted">
                      {MODEL_ORDER.filter((m) => plan.models.includes(m)).map((m) => MODELS[m].name).join(", ")}
                      {" "}with {formatTokens(plan.limits.fiveHourTokens)} tokens per 5 hours
                    </p>
                  </li>
                );
              })}
            </ul>

            <div className="mt-12 hidden md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-line-strong text-[13px] text-subtle">
                    <th scope="col" className="pb-3 pr-6 font-medium">Plan</th>
                    <th scope="col" className="pb-3 pr-6 font-medium">Price</th>
                    <th scope="col" className="pb-3 pr-6 font-medium">Models</th>
                    <th scope="col" className="pb-3 text-right font-medium">Tokens per 5 hours</th>
                  </tr>
                </thead>
                <tbody>
                  {PLAN_ORDER.map((id) => {
                    const plan = PLANS[id];
                    return (
                      <tr key={id} className="border-b border-line">
                        <th scope="row" className="py-4 pr-6 text-[15px] font-semibold">{plan.name}</th>
                        <td className="py-4 pr-6 text-[15px] tabular-nums">{formatPrice(plan.monthlyPriceUsd)}</td>
                        <td className="py-4 pr-6 text-[15px] text-muted">
                          {MODEL_ORDER.filter((m) => plan.models.includes(m)).map((m) => MODELS[m].name).join(", ")}
                        </td>
                        <td className="py-4 text-right text-[15px] tabular-nums text-muted">
                          {formatTokens(plan.limits.fiveHourTokens)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Closing */}
        <section className="border-t border-line atlas-motion-page">
          <div className="mx-auto flex max-w-[1120px] flex-col items-start gap-6 px-5 py-20 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <h2 className="text-[26px] font-semibold tracking-[-0.025em] sm:text-[30px]">
              Bring Atlas your next question.
            </h2>
            <Link href="/login?mode=signup" className={buttonClasses("primary", "lg")}>
              Start free
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
