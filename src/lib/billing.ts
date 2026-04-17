import type { BillingCycle, Tier } from "@/db/schema";

export const cycleMonths: Record<BillingCycle, number> = {
  monthly: 1,
  quarterly: 3,
  biannual: 6,
  annual: 12,
};

export const cycleLabels: Record<BillingCycle, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  biannual: "Biannual",
  annual: "Annual",
};

export const cycleOptions: Array<{ value: BillingCycle; label: string }> = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "biannual", label: "Biannual (every 6 months)" },
  { value: "annual", label: "Annual" },
];

export function addMonthsSafe(date: Date, months: number): Date {
  const d = new Date(date);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastOfTarget = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastOfTarget));
  return d;
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function computePeriodEnd(startIso: string, cycle: BillingCycle): string {
  const start = parseIsoDate(startIso);
  if (!start) throw new Error(`Invalid start date: ${startIso}`);
  return toIsoDate(addMonthsSafe(start, cycleMonths[cycle]));
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function priceForCycle(tier: Tier, cycle: BillingCycle): string {
  switch (cycle) {
    case "monthly":
      return tier.priceMonthly;
    case "quarterly":
      return tier.priceQuarterly;
    case "biannual":
      return tier.priceBiannual;
    case "annual":
      return tier.priceAnnual;
  }
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);
  if (!from || !to) return 0;
  const ms = to.getTime() - from.getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}
