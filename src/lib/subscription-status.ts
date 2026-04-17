import type { Subscription } from "@/db/schema";

import { daysBetween, todayIso } from "./billing";

export type DisplayStatus =
  | "active"
  | "due_soon"
  | "in_grace"
  | "pending_discontinuation"
  | "discontinued";

export const statusLabel: Record<DisplayStatus, string> = {
  active: "Active",
  due_soon: "Due soon",
  in_grace: "In grace",
  pending_discontinuation: "Pending discontinuation",
  discontinued: "Discontinued",
};

export const statusTone: Record<
  DisplayStatus,
  "success" | "warning" | "danger" | "neutral"
> = {
  active: "success",
  due_soon: "warning",
  in_grace: "warning",
  pending_discontinuation: "danger",
  discontinued: "neutral",
};

export function deriveStatus(
  sub: Pick<Subscription, "status" | "currentPeriodEnd">,
  graceDays: number,
): DisplayStatus {
  if (sub.status === "discontinued") return "discontinued";
  if (sub.status === "pending_discontinuation")
    return "pending_discontinuation";

  const today = todayIso();
  const delta = daysBetween(today, sub.currentPeriodEnd);

  if (delta < -graceDays) return "pending_discontinuation";
  if (delta < 0) return "in_grace";
  if (delta <= 5) return "due_soon";
  return "active";
}
