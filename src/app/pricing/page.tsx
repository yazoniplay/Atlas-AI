import type { Metadata } from "next";
import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { buttonClasses } from "@/components/ui/button";
import { MODELS, MODEL_ORDER } from "@/config/models";
import { PLANS, PLAN_IDS, type PlanConfig, type PlanFeatures, type PlanId } from "@/config/plans";
import { siteConfig } from "@/config/site";
import { formatTokens } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Plans and pricing",
  description: "Compare Atlas AI plans: models, context window and usage per five-hour window.",
};

const RECOMMENDED: PlanId = "insight";

/** Features on the roadmap. Shown honestly as "In development" until they ship. */
const UPCOMING_FEATURES: { key: keyof PlanFeatures; label: string }[] = [
  { key: "customPersonality", label: "Custom instructions and tone" },
  { key: "memory", label: "Memory across chats" },
  { key: "skills", label: "Saved skills" },
  { key: "appConnections", label: "App connections (GitHub, Notion, Google)" },
  { key: "teamAccounts", label: "Team accounts" },
  { key: "adminControls", label: "Admin controls" },
];

const FAQ = [
  {
    q: "What is a five-hour window?",
    a: "Your allowance is measured over the last five hours, not per day. Tokens you used more than five hours ago stop counting, so capacity returns gradually instead of all at once at midnight.",
  },
  {
    q: "What is a token?",
    a: "Models read and write text in tokens, roughly three quarters of a word each. Both your messages and Atlas's replies count toward the allowance.",
  },
  {
    q: "What does the context window mean?",
    a: "It's how much of the conversation Atlas can consider at once. A bigger window lets Atlas work with longer documents and longer chats.",
  },
  {
    q: "Can I switch models in the middle of a chat?",
    a: "Yes. Pick any model your plan includes from the composer. The new model sees the whole conversation.",
  },
];

function modelNames(plan: PlanConfig) {
  return MODEL_ORDER.filter((id) => plan.models.includes(id)).map((id) => MODELS[id].name);
}

function priceParts(plan: PlanConfig): { amount: string; unit: string } {
  if (plan.monthlyPriceUsd === null) return { amount: "Custom", unit: "Billed annually" };
  if (plan.monthlyPriceUsd === 0) return { amount: "$0", unit: "Free forever" };
  return { amount: `$${plan.monthlyPriceUsd}`, unit: "per month" };
}

function PlanAction({ plan }: { plan: PlanConfig }) {
  if (plan.id === "free") {
    return (
      <Link href="/login?mode=signup" className={buttonClasses("secondary", "md", "w-full")}>
        Start free
      </Link>
    );
  }
  if (plan.monthlyPriceUsd === null) {
    return (
      <a href={`mailto:${siteConfig.salesEmail}?subject=Atlas%20Enterprise`} className={buttonClasses("secondary", "md", "w-full")}>
        Contact sales
      </a>
    );
  }
  // Self-serve checkout isn't live yet. Say so instead of linking to a dead end.
  // The title explains it on hover; the note under the grid explains it for everyone.
  return (
    <button type="button" disabled title="Online checkout opens soon" className={buttonClasses(plan.id === RECOMMENDED ? "primary" : "secondary", "md", "w-full")}>
      Coming soon
    </button>
  );
}

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main className="atlas-motion-page mx-auto max-w-[1120px] px-5 pb-24 pt-14 sm:px-8 sm:pt-20">
        <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[52px]">
          Plans and pricing
        </h1>
        <p className="mt-4 max-w-[560px] text-[17px] leading-[1.6] text-muted">
          Start on Free. Paid plans add stronger models, a bigger context window and more room in each
          five-hour window. Prices are in USD.
        </p>

        {/* Plan columns: one surface, divided, not five floating cards */}
        <div className="atlas-stagger mt-12 grid overflow-hidden rounded-[14px] border border-line-strong sm:grid-cols-2 lg:grid-cols-5">
          {PLAN_IDS.map((id) => {
            const plan = PLANS[id];
            const price = priceParts(plan);
            const recommended = id === RECOMMENDED;
            return (
              <section
                key={id}
                aria-labelledby={`plan-${id}`}
                className={cn(
                  "flex flex-col border-line-strong p-6 [&:not(:last-child)]:border-b lg:[&:not(:last-child)]:border-b-0 lg:[&:not(:last-child)]:border-r",
                  "sm:max-lg:odd:border-r",
                  recommended && "bg-accent-soft",
                )}
              >
                {/* Reserve the badge row in every column so prices line up. */}
                <div className="hidden h-5 lg:block">
                  {recommended && (
                    <span className="inline-block rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium leading-4 text-accent-fg">
                      Recommended
                    </span>
                  )}
                </div>
                {recommended && (
                  <span className="mb-2 inline-block self-start rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium leading-4 text-accent-fg lg:hidden">
                    Recommended
                  </span>
                )}
                <h2 id={`plan-${id}`} className="text-[15px] font-semibold lg:mt-2">{plan.name}</h2>
                <p className="mt-4 text-[34px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                  {price.amount}
                </p>
                <p className="mt-1.5 text-[13px] text-subtle">{price.unit}</p>
                <p className="mt-4 min-h-[44px] text-[14px] leading-[1.55] text-muted">{plan.summary}</p>
                <div className="mt-5">
                  <PlanAction plan={plan} />
                </div>
                <ul className="mt-6 space-y-2.5 text-[14px] leading-[1.45]">
                  <li className="flex gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent-text" />
                    <span>{modelNames(plan).join(", ")}</span>
                  </li>
                  <li className="flex gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent-text" />
                    <span>{formatTokens(plan.limits.fiveHourTokens)} tokens per 5 hours</span>
                  </li>
                  <li className="flex gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent-text" />
                    <span>{formatTokens(plan.limits.contextTokens)} context window</span>
                  </li>
                </ul>
              </section>
            );
          })}
        </div>

        <p className="mt-4 text-[13px] text-subtle">
          Online checkout for paid plans opens soon. Free works today with no card.
        </p>

        {/* Full comparison */}
        <section aria-labelledby="compare" className="atlas-motion-page mt-24">
          <h2 id="compare" className="text-[28px] font-semibold tracking-[-0.025em] sm:text-[32px]">
            Compare plans
          </h2>
          <p className="mt-3 max-w-[560px] text-[15px] leading-[1.6] text-muted">
            Features listed under In development ship in upcoming releases and will be included in the plans marked.
          </p>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-line-strong">
                  <th scope="col" className="sticky left-0 z-10 w-[28%] bg-bg pb-3 pr-4 font-medium text-subtle">
                    <span className="sr-only">Feature</span>
                  </th>
                  {PLAN_IDS.map((id) => (
                    <th key={id} scope="col" className="pb-3 pr-4 text-[14px] font-semibold">
                      {PLANS[id].name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <GroupRow label="Models" />
                {MODEL_ORDER.map((modelId) => (
                  <tr key={modelId} className="border-b border-line">
                    <th scope="row" className="sticky left-0 z-10 min-w-[150px] bg-bg py-3 pr-4 font-normal">{MODELS[modelId].name}</th>
                    {PLAN_IDS.map((id) => (
                      <td key={id} className="py-3 pr-4">
                        <Mark on={PLANS[id].models.includes(modelId)} />
                      </td>
                    ))}
                  </tr>
                ))}

                <GroupRow label="Capacity" />
                <tr className="border-b border-line">
                  <th scope="row" className="sticky left-0 z-10 min-w-[150px] bg-bg py-3 pr-4 font-normal">Tokens per 5 hours</th>
                  {PLAN_IDS.map((id) => (
                    <td key={id} className="py-3 pr-4 tabular-nums">{formatTokens(PLANS[id].limits.fiveHourTokens)}</td>
                  ))}
                </tr>
                <tr className="border-b border-line">
                  <th scope="row" className="sticky left-0 z-10 min-w-[150px] bg-bg py-3 pr-4 font-normal">Context window</th>
                  {PLAN_IDS.map((id) => (
                    <td key={id} className="py-3 pr-4 tabular-nums">{formatTokens(PLANS[id].limits.contextTokens)}</td>
                  ))}
                </tr>

                <GroupRow label="In development" />
                {UPCOMING_FEATURES.map((feature) => (
                  <tr key={feature.key} className="border-b border-line">
                    <th scope="row" className="sticky left-0 z-10 bg-bg py-3 pr-4 font-normal text-muted">{feature.label}</th>
                    {PLAN_IDS.map((id) => (
                      <td key={id} className="py-3 pr-4">
                        <Mark on={PLANS[id].features[feature.key]} muted />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Questions */}
        <section aria-labelledby="faq" className="atlas-motion-page mt-24 grid gap-10 md:grid-cols-[1fr_2fr] md:gap-16">
          <h2 id="faq" className="text-[28px] font-semibold tracking-[-0.025em] sm:text-[32px]">
            Questions
          </h2>
          <dl className="divide-y divide-line border-y border-line">
            {FAQ.map((item) => (
              <div key={item.q} className="py-5">
                <dt className="text-[16px] font-semibold">{item.q}</dt>
                <dd className="mt-2 max-w-[620px] text-[15px] leading-[1.65] text-muted">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function GroupRow({ label }: { label: string }) {
  return (
    <tr>
      <th colSpan={PLAN_IDS.length + 1} scope="colgroup" className="sticky left-0 pb-2 pt-8 text-left">
        <span className="text-[13px] font-semibold text-fg">{label}</span>
      </th>
    </tr>
  );
}

function Mark({ on, muted = false }: { on: boolean; muted?: boolean }) {
  return on ? (
    <Check className={cn("size-4", muted ? "text-muted" : "text-accent-text")} aria-label="Included" />
  ) : (
    <Minus className="size-4 text-line-strong" aria-label="Not included" />
  );
}
