"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { ownerNotifications } from "@/db/schema";
import { verifySession } from "@/lib/dal";
import { ownerNotificationSchema } from "@/lib/validation";

import { flattenIssues, formValue } from "./helpers";
import type { FormState } from "./types";

export type OwnerNotificationFormState = FormState<
  "type" | "value" | "label"
>;

export async function createOwnerNotificationAction(
  _prev: OwnerNotificationFormState | undefined,
  formData: FormData,
): Promise<OwnerNotificationFormState> {
  await verifySession();

  const parsed = ownerNotificationSchema.safeParse({
    type: formValue(formData, "type"),
    value: formValue(formData, "value"),
    label: formValue(formData, "label"),
  });
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  await db.insert(ownerNotifications).values({
    type: parsed.data.type,
    value: parsed.data.value,
    label: parsed.data.label || null,
    isActive: true,
  });

  revalidatePath("/settings");
  return {};
}

export async function toggleOwnerNotificationAction(formData: FormData) {
  "use server";
  await verifySession();
  const id = formValue(formData, "id");
  const active = formValue(formData, "active") === "true";
  if (!id) return;

  await db
    .update(ownerNotifications)
    .set({ isActive: !active })
    .where(eq(ownerNotifications.id, id));

  revalidatePath("/settings");
}

export async function deleteOwnerNotificationAction(formData: FormData) {
  "use server";
  await verifySession();
  const id = formValue(formData, "id");
  if (!id) return;

  await db.delete(ownerNotifications).where(eq(ownerNotifications.id, id));
  revalidatePath("/settings");
}
