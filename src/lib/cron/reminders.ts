import "server-only";

import { eq, inArray, ne } from "drizzle-orm";

import { db } from "@/db";
import {
  clientContacts,
  clients,
  ownerNotifications,
  products,
  reminderLogs,
  subscriptions,
  tiers,
  type ReminderChannel,
  type ReminderKind,
} from "@/db/schema";
import { daysBetween, priceForCycle, todayIso } from "@/lib/billing";
import { sendEmail } from "@/lib/email";
import {
  renderClientReminder,
  renderOwnerAlert,
  type ClientReminderContext,
  type OwnerAlertContext,
} from "@/lib/email-templates";
import { getGracePeriodDays } from "@/lib/settings";
import { sendSms } from "@/lib/sms";
import {
  renderClientReminderSms,
  renderOwnerAlertSms,
} from "@/lib/sms-templates";

type ClientKind = Exclude<ReminderKind, "owner_alert">;

export type RunSummary = {
  startedAt: string;
  finishedAt: string;
  today: string;
  processedSubscriptions: number;
  attempted: number;
  sent: number;
  failed: number;
  skipped: number;
  errors: Array<{
    subscriptionId: string;
    kind: ReminderKind;
    channel: ReminderChannel;
    recipient: string;
    error: string;
  }>;
};

function classifyKind(
  daysUntilDue: number,
  graceDays: number,
): ClientKind | null {
  if (daysUntilDue === 5) return "t_minus_5";
  if (daysUntilDue === 1) return "t_minus_1";
  if (daysUntilDue === 0) return "due";
  if (daysUntilDue < 0 && -daysUntilDue > graceDays) return "grace_expired";
  return null;
}

type EmailAttempt = {
  subscriptionId: string;
  contactId: string | null;
  kind: ReminderKind;
  recipient: string;
  periodEnd: string;
  subject: string;
  html: string;
};

type SmsAttempt = {
  subscriptionId: string;
  contactId: string | null;
  kind: ReminderKind;
  recipient: string;
  periodEnd: string;
  text: string;
};

type Outcome =
  | { result: "sent" }
  | { result: "failed"; error: string }
  | { result: "skipped" };

async function reserveLogRow(
  subscriptionId: string,
  contactId: string | null,
  kind: ReminderKind,
  channel: ReminderChannel,
  recipient: string,
  periodEnd: string,
): Promise<string | null> {
  const inserted = await db
    .insert(reminderLogs)
    .values({
      subscriptionId,
      contactId,
      kind,
      channel,
      recipient,
      periodEnd,
      status: "sent",
    })
    .onConflictDoNothing({
      target: [
        reminderLogs.subscriptionId,
        reminderLogs.recipient,
        reminderLogs.kind,
        reminderLogs.channel,
        reminderLogs.periodEnd,
      ],
    })
    .returning({ id: reminderLogs.id });
  return inserted[0]?.id ?? null;
}

async function markSuccess(logId: string, providerMessageId: string) {
  await db
    .update(reminderLogs)
    .set({ providerMessageId })
    .where(eq(reminderLogs.id, logId));
}

async function markFailure(logId: string, error: string) {
  await db
    .update(reminderLogs)
    .set({ status: "failed", error })
    .where(eq(reminderLogs.id, logId));
}

async function sendAndLogEmail(a: EmailAttempt): Promise<Outcome> {
  const logId = await reserveLogRow(
    a.subscriptionId,
    a.contactId,
    a.kind,
    "email",
    a.recipient,
    a.periodEnd,
  );
  if (!logId) return { result: "skipped" };

  try {
    const result = await sendEmail({
      to: a.recipient,
      subject: a.subject,
      html: a.html,
      tags: [{ name: "kind", value: a.kind }],
    });
    if (result.ok) {
      await markSuccess(logId, result.id);
      return { result: "sent" };
    }
    await markFailure(logId, result.error);
    return { result: "failed", error: result.error };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await markFailure(logId, message);
    return { result: "failed", error: message };
  }
}

async function sendAndLogSms(a: SmsAttempt): Promise<Outcome> {
  const logId = await reserveLogRow(
    a.subscriptionId,
    a.contactId,
    a.kind,
    "sms",
    a.recipient,
    a.periodEnd,
  );
  if (!logId) return { result: "skipped" };

  try {
    const result = await sendSms({ to: a.recipient, message: a.text });
    if (result.ok) {
      await markSuccess(logId, result.id);
      return { result: "sent" };
    }
    await markFailure(logId, result.error);
    return { result: "failed", error: result.error };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await markFailure(logId, message);
    return { result: "failed", error: message };
  }
}

export async function runReminders(): Promise<RunSummary> {
  const startedAt = new Date().toISOString();
  const today = todayIso();
  const graceDays = await getGracePeriodDays();

  const subs = await db
    .select({
      subscription: subscriptions,
      client: clients,
      tier: tiers,
      product: products,
    })
    .from(subscriptions)
    .innerJoin(clients, eq(clients.id, subscriptions.clientId))
    .innerJoin(tiers, eq(tiers.id, subscriptions.tierId))
    .innerJoin(products, eq(products.id, tiers.productId))
    .where(ne(subscriptions.status, "discontinued"));

  const summary: RunSummary = {
    startedAt,
    finishedAt: "",
    today,
    processedSubscriptions: subs.length,
    attempted: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
    errors: [],
  };

  if (subs.length === 0) {
    summary.finishedAt = new Date().toISOString();
    return summary;
  }

  const clientIds = Array.from(new Set(subs.map((s) => s.client.id)));
  const contacts = await db
    .select()
    .from(clientContacts)
    .where(inArray(clientContacts.clientId, clientIds));

  const contactsByClient = new Map<string, typeof contacts>();
  for (const c of contacts) {
    const arr = contactsByClient.get(c.clientId) ?? [];
    arr.push(c);
    contactsByClient.set(c.clientId, arr);
  }

  const owners = await db
    .select()
    .from(ownerNotifications)
    .where(eq(ownerNotifications.isActive, true));

  const record = (
    outcome: Outcome,
    ctx: {
      subscriptionId: string;
      kind: ReminderKind;
      channel: ReminderChannel;
      recipient: string;
    },
  ) => {
    summary.attempted += 1;
    if (outcome.result === "sent") summary.sent += 1;
    else if (outcome.result === "failed") {
      summary.failed += 1;
      summary.errors.push({ ...ctx, error: outcome.error });
    } else summary.skipped += 1;
  };

  for (const s of subs) {
    const daysUntilDue = daysBetween(today, s.subscription.currentPeriodEnd);
    const kind = classifyKind(daysUntilDue, graceDays);
    if (!kind) continue;

    const price = priceForCycle(s.tier, s.subscription.billingCycle);
    const periodEnd = s.subscription.currentPeriodEnd;
    const baseCtx = {
      subscriptionId: s.subscription.id,
      companyName: s.client.name,
      productName: s.product.name,
      tierName: s.tier.name,
      billingCycle: s.subscription.billingCycle,
      amountEtb: price,
      currentPeriodEnd: periodEnd,
    };

    const contactRows = contactsByClient.get(s.client.id) ?? [];

    for (const contact of contactRows) {
      const ctx: ClientReminderContext = {
        ...baseCtx,
        contactName: contact.name,
        graceDays,
      };

      if (contact.email) {
        const rendered = renderClientReminder(kind, ctx);
        const outcome = await sendAndLogEmail({
          subscriptionId: s.subscription.id,
          contactId: contact.id,
          kind,
          recipient: contact.email,
          periodEnd,
          subject: rendered.subject,
          html: rendered.html,
        });
        record(outcome, {
          subscriptionId: s.subscription.id,
          kind,
          channel: "email",
          recipient: contact.email,
        });
      }

      if (contact.phone) {
        const rendered = renderClientReminderSms(kind, ctx);
        const outcome = await sendAndLogSms({
          subscriptionId: s.subscription.id,
          contactId: contact.id,
          kind,
          recipient: contact.phone,
          periodEnd,
          text: rendered.text,
        });
        record(outcome, {
          subscriptionId: s.subscription.id,
          kind,
          channel: "sms",
          recipient: contact.phone,
        });
      }
    }

    if (kind === "grace_expired" && owners.length > 0) {
      const ownerCtx: OwnerAlertContext = {
        ...baseCtx,
        daysOverdue: -daysUntilDue,
      };

      for (const owner of owners) {
        if (owner.type === "email") {
          const rendered = renderOwnerAlert(ownerCtx);
          const outcome = await sendAndLogEmail({
            subscriptionId: s.subscription.id,
            contactId: null,
            kind: "owner_alert",
            recipient: owner.value,
            periodEnd,
            subject: rendered.subject,
            html: rendered.html,
          });
          record(outcome, {
            subscriptionId: s.subscription.id,
            kind: "owner_alert",
            channel: "email",
            recipient: owner.value,
          });
        } else {
          const rendered = renderOwnerAlertSms(ownerCtx);
          const outcome = await sendAndLogSms({
            subscriptionId: s.subscription.id,
            contactId: null,
            kind: "owner_alert",
            recipient: owner.value,
            periodEnd,
            text: rendered.text,
          });
          record(outcome, {
            subscriptionId: s.subscription.id,
            kind: "owner_alert",
            channel: "sms",
            recipient: owner.value,
          });
        }
      }
    }
  }

  summary.finishedAt = new Date().toISOString();
  return summary;
}
