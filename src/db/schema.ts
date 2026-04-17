import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
};

const price = (name: string) => numeric(name, { precision: 12, scale: 2 });

export const billingCycleEnum = pgEnum("billing_cycle", [
  "monthly",
  "quarterly",
  "biannual",
  "annual",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "active",
  "due",
  "in_grace",
  "pending_discontinuation",
  "discontinued",
]);

export const contactTypeEnum = pgEnum("contact_type", ["email", "phone"]);

export const reminderKindEnum = pgEnum("reminder_kind", [
  "t_minus_5",
  "t_minus_1",
  "due",
  "grace_expired",
  "owner_alert",
]);

export const reminderChannelEnum = pgEnum("reminder_channel", [
  "email",
  "sms",
]);

export const reminderStatusEnum = pgEnum("reminder_status", ["sent", "failed"]);

export const admins = pgTable("admins", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  ...timestamps,
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  ...timestamps,
});

export const tiers = pgTable(
  "tiers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    priceMonthly: price("price_monthly").notNull(),
    priceQuarterly: price("price_quarterly").notNull(),
    priceBiannual: price("price_biannual").notNull(),
    priceAnnual: price("price_annual").notNull(),
    ...timestamps,
  },
  (table) => [index("tiers_product_id_idx").on(table.productId)],
);

export const clients = pgTable("clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  companyName: text("company_name"),
  notes: text("notes"),
  ...timestamps,
});

export const clientContacts = pgTable(
  "client_contacts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    type: contactTypeEnum("type").notNull(),
    value: text("value").notNull(),
    label: text("label"),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("client_contacts_client_id_idx").on(table.clientId)],
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .unique()
      .references(() => clients.id, { onDelete: "cascade" }),
    tierId: uuid("tier_id")
      .notNull()
      .references(() => tiers.id, { onDelete: "restrict" }),
    billingCycle: billingCycleEnum("billing_cycle").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    currentPeriodEnd: date("current_period_end", { mode: "string" }).notNull(),
    status: subscriptionStatusEnum("status").notNull().default("active"),
    discontinuedAt: timestamp("discontinued_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("subscriptions_status_idx").on(table.status),
    index("subscriptions_period_end_idx").on(table.currentPeriodEnd),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subscriptionId: uuid("subscription_id")
      .notNull()
      .references(() => subscriptions.id, { onDelete: "cascade" }),
    amountEtb: price("amount_etb").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull(),
    periodStart: date("period_start", { mode: "string" }).notNull(),
    periodEnd: date("period_end", { mode: "string" }).notNull(),
    method: text("method"),
    notes: text("notes"),
    recordedBy: uuid("recorded_by").references(() => admins.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("payments_subscription_id_idx").on(table.subscriptionId),
    index("payments_paid_at_idx").on(table.paidAt),
  ],
);

export const reminderLogs = pgTable(
  "reminder_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subscriptionId: uuid("subscription_id")
      .notNull()
      .references(() => subscriptions.id, { onDelete: "cascade" }),
    contactId: uuid("contact_id").references(() => clientContacts.id, {
      onDelete: "set null",
    }),
    kind: reminderKindEnum("kind").notNull(),
    channel: reminderChannelEnum("channel").notNull(),
    recipient: text("recipient").notNull(),
    periodEnd: date("period_end", { mode: "string" }).notNull(),
    status: reminderStatusEnum("status").notNull(),
    error: text("error"),
    providerMessageId: text("provider_message_id"),
    providerStatus: text("provider_status"),
    providerStatusCheckedAt: timestamp("provider_status_checked_at", {
      withTimezone: true,
    }),
    sentAt: timestamp("sent_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("reminder_logs_idempotency_idx").on(
      table.subscriptionId,
      table.recipient,
      table.kind,
      table.channel,
      table.periodEnd,
    ),
    index("reminder_logs_channel_sent_at_idx").on(
      table.channel,
      table.sentAt,
    ),
  ],
);

export const ownerNotifications = pgTable("owner_notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: contactTypeEnum("type").notNull(),
  value: text("value").notNull(),
  label: text("label"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const appSettings = pgTable(
  "app_settings",
  {
    id: integer("id").primaryKey().default(1),
    gracePeriodDays: integer("grace_period_days").notNull().default(7),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check("app_settings_single_row", sql`${table.id} = 1`)],
);

export const productsRelations = relations(products, ({ many }) => ({
  tiers: many(tiers),
}));

export const tiersRelations = relations(tiers, ({ one, many }) => ({
  product: one(products, {
    fields: [tiers.productId],
    references: [products.id],
  }),
  subscriptions: many(subscriptions),
}));

export const clientsRelations = relations(clients, ({ many, one }) => ({
  contacts: many(clientContacts),
  subscription: one(subscriptions, {
    fields: [clients.id],
    references: [subscriptions.clientId],
  }),
}));

export const clientContactsRelations = relations(clientContacts, ({ one }) => ({
  client: one(clients, {
    fields: [clientContacts.clientId],
    references: [clients.id],
  }),
}));

export const subscriptionsRelations = relations(
  subscriptions,
  ({ one, many }) => ({
    client: one(clients, {
      fields: [subscriptions.clientId],
      references: [clients.id],
    }),
    tier: one(tiers, {
      fields: [subscriptions.tierId],
      references: [tiers.id],
    }),
    payments: many(payments),
    reminders: many(reminderLogs),
  }),
);

export const paymentsRelations = relations(payments, ({ one }) => ({
  subscription: one(subscriptions, {
    fields: [payments.subscriptionId],
    references: [subscriptions.id],
  }),
  recordedBy: one(admins, {
    fields: [payments.recordedBy],
    references: [admins.id],
  }),
}));

export const reminderLogsRelations = relations(reminderLogs, ({ one }) => ({
  subscription: one(subscriptions, {
    fields: [reminderLogs.subscriptionId],
    references: [subscriptions.id],
  }),
  contact: one(clientContacts, {
    fields: [reminderLogs.contactId],
    references: [clientContacts.id],
  }),
}));

export type Admin = typeof admins.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Tier = typeof tiers.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type ClientContact = typeof clientContacts.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type ReminderLog = typeof reminderLogs.$inferSelect;
export type OwnerNotification = typeof ownerNotifications.$inferSelect;
export type AppSettings = typeof appSettings.$inferSelect;
export type BillingCycle = (typeof billingCycleEnum.enumValues)[number];
export type SubscriptionStatus =
  (typeof subscriptionStatusEnum.enumValues)[number];
export type ReminderKind = (typeof reminderKindEnum.enumValues)[number];
export type ReminderChannel = (typeof reminderChannelEnum.enumValues)[number];
export type ReminderStatus = (typeof reminderStatusEnum.enumValues)[number];
