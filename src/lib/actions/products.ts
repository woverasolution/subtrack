"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { products } from "@/db/schema";
import { verifySession } from "@/lib/dal";
import { productSchema } from "@/lib/validation";

import { flattenIssues, formValue } from "./helpers";
import type { FormState } from "./types";

export type ProductFormState = FormState<"name" | "description">;

function readProductForm(fd: FormData) {
  return {
    name: formValue(fd, "name"),
    description: formValue(fd, "description"),
  };
}

export async function createProductAction(
  _prev: ProductFormState | undefined,
  formData: FormData,
): Promise<ProductFormState> {
  await verifySession();

  const parsed = productSchema.safeParse(readProductForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  const [row] = await db
    .insert(products)
    .values({
      name: parsed.data.name,
      description: parsed.data.description || null,
    })
    .returning({ id: products.id });

  revalidatePath("/products");
  redirect(`/products/${row.id}`);
}

export async function updateProductAction(
  productId: string,
  _prev: ProductFormState | undefined,
  formData: FormData,
): Promise<ProductFormState> {
  await verifySession();

  const parsed = productSchema.safeParse(readProductForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  await db
    .update(products)
    .set({
      name: parsed.data.name,
      description: parsed.data.description || null,
      updatedAt: new Date(),
    })
    .where(eq(products.id, productId));

  revalidatePath("/products");
  revalidatePath(`/products/${productId}`);
  redirect(`/products/${productId}`);
}

export async function deleteProductAction(formData: FormData) {
  "use server";
  await verifySession();
  const productId = formValue(formData, "productId");
  if (!productId) return;
  await db.delete(products).where(eq(products.id, productId));
  revalidatePath("/products");
  redirect("/products");
}
