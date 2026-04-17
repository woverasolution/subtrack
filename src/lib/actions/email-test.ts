"use server";

import { and, desc, eq, isNotNull } from "drizzle-orm";

import { db } from "@/db";
import {
  clientContacts,
  clients,
  products,
  subscriptions,
  tiers,
} from "@/db/schema";
import { priceForCycle } from "@/lib/billing";
import { getAdmin } from "@/lib/dal";
import { sendEmail } from "@/lib/email";
import {
  renderClientReminder,
  type ClientReminderContext,
} from "@/lib/email-templates";
import { getGracePeriodDays } from "@/lib/settings";

export type TestEmailState =
  | { status: "idle" }
  | { status: "ok"; messageId: string; to: string }
  | { status: "error"; message: string };

async function buildSampleContext(): Promise<ClientReminderContext> {
  const [row] = await db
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
    .orderBy(desc(subscriptions.createdAt))
    .limit(1);

  const graceDays = await getGracePeriodDays();

  if (row) {
    const [contact] = await db
      .select({ name: clientContacts.name })
      .from(clientContacts)
      .where(
        and(
          eq(clientContacts.clientId, row.client.id),
          isNotNull(clientContacts.email),
        ),
      )
      .orderBy(desc(clientContacts.isPrimary), clientContacts.createdAt)
      .limit(1);

    return {
      subscriptionId: row.subscription.id,
      companyName: row.client.name,
      contactName: contact?.name ?? "there",
      productName: row.product.name,
      tierName: row.tier.name,
      billingCycle: row.subscription.billingCycle,
      amountEtb: priceForCycle(row.tier, row.subscription.billingCycle),
      currentPeriodEnd: row.subscription.currentPeriodEnd,
      graceDays,
    };
  }

  return {
    subscriptionId: "00000000-0000-0000-0000-000000000000",
    companyName: "Sample Company PLC",
    contactName: "Sample Client",
    productName: "SubTrack",
    tierName: "Pro",
    billingCycle: "monthly",
    amountEtb: "9999.00",
    currentPeriodEnd: "2026-05-01",
    graceDays,
  };
}

export async function sendTestEmailAction(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _prev: TestEmailState | undefined,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _formData: FormData,
): Promise<TestEmailState> {
  const admin = await getAdmin();

  try {
    const ctx = await buildSampleContext();
    const { subject, html } = renderClientReminder("t_minus_5", ctx);
    const result = await sendEmail({
      to: admin.email,
      subject: `[TEST] ${subject}`,
      html,
      tags: [
        { name: "category", value: "test" },
        { name: "template", value: "t_minus_5" },
      ],
    });

    if (!result.ok) {
      return { status: "error", message: result.error };
    }
    return { status: "ok", messageId: result.id, to: admin.email };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : String(err),
    };
  }
}
