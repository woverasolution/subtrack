import "server-only";

import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { appSettings, ownerNotifications } from "@/db/schema";
import type { AppSettings, OwnerNotification } from "@/db/schema";

const DEFAULT_GRACE_PERIOD_DAYS = 7;

export async function getAppSettings(): Promise<AppSettings> {
  const [row] = await db.select().from(appSettings).limit(1);
  if (row) return row;

  const [inserted] = await db
    .insert(appSettings)
    .values({ id: 1, gracePeriodDays: DEFAULT_GRACE_PERIOD_DAYS })
    .onConflictDoNothing()
    .returning();

  if (inserted) return inserted;

  const [existing] = await db.select().from(appSettings).limit(1);
  return existing!;
}

export async function getGracePeriodDays(): Promise<number> {
  const settings = await getAppSettings();
  return settings.gracePeriodDays;
}

export async function updateGracePeriodDays(days: number): Promise<void> {
  await db
    .insert(appSettings)
    .values({ id: 1, gracePeriodDays: days, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: appSettings.id,
      set: { gracePeriodDays: days, updatedAt: new Date() },
    });
}

export async function listOwnerNotifications(): Promise<OwnerNotification[]> {
  return db
    .select()
    .from(ownerNotifications)
    .orderBy(asc(ownerNotifications.type), asc(ownerNotifications.createdAt));
}

export async function listActiveOwnerNotifications(): Promise<
  OwnerNotification[]
> {
  return db
    .select()
    .from(ownerNotifications)
    .where(eq(ownerNotifications.isActive, true))
    .orderBy(asc(ownerNotifications.type));
}
