/** 120000 -> "120K", 1500000 -> "1.5M". */
export function formatTokens(value: number): string {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${Number.isInteger(millions) ? millions : millions.toFixed(1)}M`;
  }
  if (value >= 1_000) {
    const thousands = value / 1_000;
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}K`;
  }
  return Math.round(value).toLocaleString("en-US");
}

/** Monthly price label. `null` means the plan is sold by the sales team. */
export function formatPrice(monthlyUsd: number | null): string {
  if (monthlyUsd === null) return "Custom";
  if (monthlyUsd === 0) return "$0";
  return `$${monthlyUsd}/mo`;
}
