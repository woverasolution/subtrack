import { daysBetween, todayIso } from "./billing";
import type {
  ClientReminderContext,
  OwnerAlertContext,
  ReminderKind,
} from "./email-templates";
import { formatDate, formatEtb } from "./format";

export type RenderedSms = { text: string };

const BRAND = "SubTrack";

function refNumber(subscriptionId: string): string {
  return subscriptionId.replace(/-/g, "").slice(0, 8).toUpperCase();
}

type StageCopy = (ctx: ClientReminderContext) => string;

const stages: Record<Exclude<ReminderKind, "owner_alert">, StageCopy> = {
  t_minus_5: (ctx) =>
    `${BRAND}: Hi ${ctx.contactName}, ${ctx.companyName}'s ${ctx.productName} ${ctx.tierName} (${formatEtb(ctx.amountEtb)}) renews ${formatDate(ctx.currentPeriodEnd)}. Ref #${refNumber(ctx.subscriptionId)}.`,
  t_minus_1: (ctx) =>
    `${BRAND}: Hi ${ctx.contactName}, ${ctx.companyName}'s ${ctx.productName} ${ctx.tierName} (${formatEtb(ctx.amountEtb)}) renews tomorrow (${formatDate(ctx.currentPeriodEnd)}). Ref #${refNumber(ctx.subscriptionId)}.`,
  due: (ctx) =>
    `${BRAND}: Hi ${ctx.contactName}, ${ctx.companyName}'s ${ctx.productName} ${ctx.tierName} (${formatEtb(ctx.amountEtb)}) is due today. You have a ${ctx.graceDays}-day grace window. Ref #${refNumber(ctx.subscriptionId)}.`,
  grace_expired: (ctx) => {
    const overdue = Math.max(
      0,
      -daysBetween(todayIso(), ctx.currentPeriodEnd),
    );
    return `${BRAND}: Hi ${ctx.contactName}, ${ctx.companyName}'s ${ctx.productName} ${ctx.tierName} renewal (due ${formatDate(ctx.currentPeriodEnd)}) is ${overdue}d past the ${ctx.graceDays}-day grace period. Please arrange payment. Ref #${refNumber(ctx.subscriptionId)}.`;
  },
};

export function renderClientReminderSms(
  kind: Exclude<ReminderKind, "owner_alert">,
  ctx: ClientReminderContext,
): RenderedSms {
  return { text: stages[kind](ctx) };
}

export function renderOwnerAlertSms(ctx: OwnerAlertContext): RenderedSms {
  return {
    text: `${BRAND} owner alert: ${ctx.companyName} is ${ctx.daysOverdue}d past ${formatDate(ctx.currentPeriodEnd)} renewal. Grace expired — review in SubTrack.`,
  };
}
