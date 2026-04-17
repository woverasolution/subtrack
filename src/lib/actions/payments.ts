"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { payments, subscriptions } from "@/db/schema";
import { computePeriodEnd } from "@/lib/billing";
import { verifySession } from "@/lib/dal";
import { paymentEditSchema, paymentSchema } from "@/lib/validation";

import { flattenIssues, formValue } from "./helpers";
import type { FormState } from "./types";

export type PaymentFormState = FormState<
  "amountEtb" | "paidAt" | "periodStart" | "periodEnd" | "method" | "notes"
>;

export type PaymentEditFormState = FormState<
  "amountEtb" | "paidAt" | "method" | "notes"
>;

function readPaymentForm(fd: FormData) {
  return {
    amountEtb: formValue(fd, "amountEtb"),
    paidAt: formValue(fd, "paidAt"),
    periodStart: formValue(fd, "periodStart"),
    periodEnd: formValue(fd, "periodEnd"),
    method: formValue(fd, "method"),
    notes: formValue(fd, "notes"),
  };
}

function readPaymentEditForm(fd: FormData) {
  return {
    amountEtb: formValue(fd, "amountEtb"),
    paidAt: formValue(fd, "paidAt"),
    method: formValue(fd, "method"),
    notes: formValue(fd, "notes"),
  };
}

export async function recordPaymentAction(
  clientId: string,
  subscriptionId: string,
  _prev: PaymentFormState | undefined,
  formData: FormData,
): Promise<PaymentFormState> {
  const admin = await verifySession();

  const parsed = paymentSchema.safeParse(readPaymentForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  const [sub] = await db
    .select({
      id: subscriptions.id,
      clientId: subscriptions.clientId,
      billingCycle: subscriptions.billingCycle,
    })
    .from(subscriptions)
    .where(eq(subscriptions.id, subscriptionId))
    .limit(1);

  if (!sub || sub.clientId !== clientId) {
    return { error: "Subscription not found." };
  }

  const { amountEtb, paidAt, periodStart, periodEnd, method, notes } =
    parsed.data;

  await db.insert(payments).values({
    subscriptionId,
    amountEtb,
    paidAt: new Date(`${paidAt}T00:00:00Z`),
    periodStart,
    periodEnd,
    method: method || null,
    notes: notes || null,
    recordedBy: admin.adminId,
  });

  const newCurrentPeriodEnd = computePeriodEnd(periodEnd, sub.billingCycle);

  await db
    .update(subscriptions)
    .set({
      currentPeriodEnd: newCurrentPeriodEnd,
      status: "active",
      discontinuedAt: null,
      updatedAt: new Date(),
    })
    .where(eq(subscriptions.id, subscriptionId));

  revalidatePath("/dashboard");
  revalidatePath("/payments");
  revalidatePath(`/clients/${clientId}`);
  redirect(`/clients/${clientId}`);
}

export async function updatePaymentAction(
  clientId: string,
  paymentId: string,
  _prev: PaymentEditFormState | undefined,
  formData: FormData,
): Promise<PaymentEditFormState> {
  await verifySession();

  const parsed = paymentEditSchema.safeParse(readPaymentEditForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  const { amountEtb, paidAt, method, notes } = parsed.data;

  await db
    .update(payments)
    .set({
      amountEtb,
      paidAt: new Date(`${paidAt}T00:00:00Z`),
      method: method || null,
      notes: notes || null,
    })
    .where(eq(payments.id, paymentId));

  revalidatePath("/payments");
  revalidatePath(`/clients/${clientId}`);
  redirect(`/clients/${clientId}`);
}

export async function deletePaymentAction(formData: FormData) {
  "use server";
  await verifySession();
  const clientId = formValue(formData, "clientId");
  const paymentId = formValue(formData, "paymentId");
  const subscriptionId = formValue(formData, "subscriptionId");
  if (!clientId || !paymentId || !subscriptionId) return;

  await db
    .delete(payments)
    .where(
      and(eq(payments.id, paymentId), eq(payments.subscriptionId, subscriptionId)),
    );

  revalidatePath("/payments");
  revalidatePath(`/clients/${clientId}`);
}
