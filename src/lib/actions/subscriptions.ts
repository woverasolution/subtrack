"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { subscriptions, tiers } from "@/db/schema";
import { computePeriodEnd } from "@/lib/billing";
import { verifySession } from "@/lib/dal";
import { subscriptionSchema } from "@/lib/validation";

import { flattenIssues, formValue } from "./helpers";
import type { FormState } from "./types";

export type SubscriptionFormState = FormState<
  "tierId" | "billingCycle" | "startDate"
>;

function readSubscriptionForm(fd: FormData) {
  return {
    tierId: formValue(fd, "tierId"),
    billingCycle: formValue(fd, "billingCycle"),
    startDate: formValue(fd, "startDate"),
  };
}

async function assertTierExists(tierId: string) {
  const [tier] = await db
    .select({ id: tiers.id })
    .from(tiers)
    .where(eq(tiers.id, tierId))
    .limit(1);
  return Boolean(tier);
}

export async function assignSubscriptionAction(
  clientId: string,
  _prev: SubscriptionFormState | undefined,
  formData: FormData,
): Promise<SubscriptionFormState> {
  await verifySession();

  const parsed = subscriptionSchema.safeParse(readSubscriptionForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  if (!(await assertTierExists(parsed.data.tierId))) {
    return { fieldErrors: { tierId: "Tier not found." } };
  }

  const { tierId, billingCycle, startDate } = parsed.data;
  const currentPeriodEnd = computePeriodEnd(startDate, billingCycle);

  await db.insert(subscriptions).values({
    clientId,
    tierId,
    billingCycle,
    startDate,
    currentPeriodEnd,
    status: "active",
  });

  revalidatePath("/dashboard");
  revalidatePath("/clients");
  revalidatePath(`/clients/${clientId}`);
  redirect(`/clients/${clientId}`);
}

export async function updateSubscriptionAction(
  clientId: string,
  subscriptionId: string,
  _prev: SubscriptionFormState | undefined,
  formData: FormData,
): Promise<SubscriptionFormState> {
  await verifySession();

  const parsed = subscriptionSchema.safeParse(readSubscriptionForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  if (!(await assertTierExists(parsed.data.tierId))) {
    return { fieldErrors: { tierId: "Tier not found." } };
  }

  const { tierId, billingCycle, startDate } = parsed.data;
  const currentPeriodEnd = computePeriodEnd(startDate, billingCycle);

  await db
    .update(subscriptions)
    .set({
      tierId,
      billingCycle,
      startDate,
      currentPeriodEnd,
      updatedAt: new Date(),
    })
    .where(eq(subscriptions.id, subscriptionId));

  revalidatePath("/dashboard");
  revalidatePath(`/clients/${clientId}`);
  redirect(`/clients/${clientId}`);
}

export async function discontinueSubscriptionAction(formData: FormData) {
  "use server";
  await verifySession();
  const clientId = formValue(formData, "clientId");
  const subscriptionId = formValue(formData, "subscriptionId");
  if (!clientId || !subscriptionId) return;

  await db
    .update(subscriptions)
    .set({
      status: "discontinued",
      discontinuedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(subscriptions.id, subscriptionId));

  revalidatePath("/dashboard");
  revalidatePath(`/clients/${clientId}`);
}

export async function reactivateSubscriptionAction(formData: FormData) {
  "use server";
  await verifySession();
  const clientId = formValue(formData, "clientId");
  const subscriptionId = formValue(formData, "subscriptionId");
  if (!clientId || !subscriptionId) return;

  await db
    .update(subscriptions)
    .set({
      status: "active",
      discontinuedAt: null,
      updatedAt: new Date(),
    })
    .where(eq(subscriptions.id, subscriptionId));

  revalidatePath("/dashboard");
  revalidatePath(`/clients/${clientId}`);
}
