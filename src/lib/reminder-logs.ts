import "server-only";

import { desc, eq } from "drizzle-orm";

import { db } from "@/db";
import {
  clientContacts,
  clients,
  products,
  reminderLogs,
  subscriptions,
  tiers,
  type ReminderChannel,
} from "@/db/schema";

export type ReminderLogRow = {
  id: string;
  subscriptionId: string;
  kind: (typeof reminderLogs.$inferSelect)["kind"];
  channel: ReminderChannel;
  recipient: string;
  periodEnd: string;
  status: (typeof reminderLogs.$inferSelect)["status"];
  error: string | null;
  providerMessageId: string | null;
  providerStatus: string | null;
  providerStatusCheckedAt: Date | null;
  sentAt: Date;
  clientId: string;
  companyName: string;
  contactName: string | null;
  contactRole: string | null;
  productName: string;
  tierName: string;
};

export async function listReminderLogs(
  channel: ReminderChannel,
  limit = 200,
): Promise<ReminderLogRow[]> {
  return db
    .select({
      id: reminderLogs.id,
      subscriptionId: reminderLogs.subscriptionId,
      kind: reminderLogs.kind,
      channel: reminderLogs.channel,
      recipient: reminderLogs.recipient,
      periodEnd: reminderLogs.periodEnd,
      status: reminderLogs.status,
      error: reminderLogs.error,
      providerMessageId: reminderLogs.providerMessageId,
      providerStatus: reminderLogs.providerStatus,
      providerStatusCheckedAt: reminderLogs.providerStatusCheckedAt,
      sentAt: reminderLogs.sentAt,
      clientId: clients.id,
      companyName: clients.name,
      contactName: clientContacts.name,
      contactRole: clientContacts.role,
      productName: products.name,
      tierName: tiers.name,
    })
    .from(reminderLogs)
    .innerJoin(subscriptions, eq(subscriptions.id, reminderLogs.subscriptionId))
    .innerJoin(clients, eq(clients.id, subscriptions.clientId))
    .innerJoin(tiers, eq(tiers.id, subscriptions.tierId))
    .innerJoin(products, eq(products.id, tiers.productId))
    .leftJoin(
      clientContacts,
      eq(clientContacts.id, reminderLogs.contactId),
    )
    .where(eq(reminderLogs.channel, channel))
    .orderBy(desc(reminderLogs.sentAt))
    .limit(limit);
}
