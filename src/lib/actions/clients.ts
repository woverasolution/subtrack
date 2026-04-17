"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { clients } from "@/db/schema";
import { verifySession } from "@/lib/dal";
import { clientSchema } from "@/lib/validation";

import { flattenIssues, formValue } from "./helpers";
import type { FormState } from "./types";

export type ClientFormState = FormState<"name" | "companyName" | "notes">;

function readClientForm(fd: FormData) {
  return {
    name: formValue(fd, "name"),
    companyName: formValue(fd, "companyName"),
    notes: formValue(fd, "notes"),
  };
}

export async function createClientAction(
  _prev: ClientFormState | undefined,
  formData: FormData,
): Promise<ClientFormState> {
  await verifySession();

  const parsed = clientSchema.safeParse(readClientForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  const [row] = await db
    .insert(clients)
    .values({
      name: parsed.data.name,
      companyName: parsed.data.companyName || null,
      notes: parsed.data.notes || null,
    })
    .returning({ id: clients.id });

  revalidatePath("/clients");
  redirect(`/clients/${row.id}`);
}

export async function updateClientAction(
  clientId: string,
  _prev: ClientFormState | undefined,
  formData: FormData,
): Promise<ClientFormState> {
  await verifySession();

  const parsed = clientSchema.safeParse(readClientForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  await db
    .update(clients)
    .set({
      name: parsed.data.name,
      companyName: parsed.data.companyName || null,
      notes: parsed.data.notes || null,
      updatedAt: new Date(),
    })
    .where(eq(clients.id, clientId));

  revalidatePath("/clients");
  revalidatePath(`/clients/${clientId}`);
  redirect(`/clients/${clientId}`);
}

export async function deleteClientAction(formData: FormData) {
  "use server";
  await verifySession();
  const clientId = formValue(formData, "clientId");
  if (!clientId) return;
  await db.delete(clients).where(eq(clients.id, clientId));
  revalidatePath("/clients");
  redirect("/clients");
}
