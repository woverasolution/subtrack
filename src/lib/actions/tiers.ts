"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { tiers } from "@/db/schema";
import { verifySession } from "@/lib/dal";
import { tierSchema } from "@/lib/validation";

import { flattenIssues, formValue } from "./helpers";
import type { FormState } from "./types";

export type TierFormState = FormState<
  "name" | "priceMonthly" | "priceQuarterly" | "priceBiannual" | "priceAnnual"
>;

function readTierForm(fd: FormData) {
  return {
    name: formValue(fd, "name"),
    priceMonthly: formValue(fd, "priceMonthly"),
    priceQuarterly: formValue(fd, "priceQuarterly"),
    priceBiannual: formValue(fd, "priceBiannual"),
    priceAnnual: formValue(fd, "priceAnnual"),
  };
}

export async function createTierAction(
  productId: string,
  _prev: TierFormState | undefined,
  formData: FormData,
): Promise<TierFormState> {
  await verifySession();

  const parsed = tierSchema.safeParse(readTierForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  await db.insert(tiers).values({
    productId,
    name: parsed.data.name,
    priceMonthly: parsed.data.priceMonthly,
    priceQuarterly: parsed.data.priceQuarterly,
    priceBiannual: parsed.data.priceBiannual,
    priceAnnual: parsed.data.priceAnnual,
  });

  revalidatePath(`/products/${productId}`);
  redirect(`/products/${productId}`);
}

export async function updateTierAction(
  productId: string,
  tierId: string,
  _prev: TierFormState | undefined,
  formData: FormData,
): Promise<TierFormState> {
  await verifySession();

  const parsed = tierSchema.safeParse(readTierForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  await db
    .update(tiers)
    .set({
      name: parsed.data.name,
      priceMonthly: parsed.data.priceMonthly,
      priceQuarterly: parsed.data.priceQuarterly,
      priceBiannual: parsed.data.priceBiannual,
      priceAnnual: parsed.data.priceAnnual,
      updatedAt: new Date(),
    })
    .where(and(eq(tiers.id, tierId), eq(tiers.productId, productId)));

  revalidatePath(`/products/${productId}`);
  redirect(`/products/${productId}`);
}

export async function deleteTierAction(formData: FormData) {
  "use server";
  await verifySession();
  const productId = formValue(formData, "productId");
  const tierId = formValue(formData, "tierId");
  if (!productId || !tierId) return;
  await db
    .delete(tiers)
    .where(and(eq(tiers.id, tierId), eq(tiers.productId, productId)));
  revalidatePath(`/products/${productId}`);
  redirect(`/products/${productId}`);
}
