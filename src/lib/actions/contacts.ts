"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { clientContacts } from "@/db/schema";
import { verifySession } from "@/lib/dal";
import { contactSchema } from "@/lib/validation";

import { flattenIssues, formValue } from "./helpers";
import type { FormState } from "./types";

export type ContactFormState = FormState<"type" | "value" | "label">;

function readContactForm(fd: FormData) {
  const type = formValue(fd, "type");
  return {
    type: (type === "phone" ? "phone" : "email") as "email" | "phone",
    value: formValue(fd, "value"),
    label: formValue(fd, "label"),
    isPrimary: fd.get("isPrimary") === "on",
  };
}

export async function addContactAction(
  clientId: string,
  _prev: ContactFormState | undefined,
  formData: FormData,
): Promise<ContactFormState> {
  await verifySession();

  const parsed = contactSchema.safeParse(readContactForm(formData));
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  const { type, value, label, isPrimary } = parsed.data;

  if (isPrimary) {
    await db
      .update(clientContacts)
      .set({ isPrimary: false })
      .where(
        and(
          eq(clientContacts.clientId, clientId),
          eq(clientContacts.type, type),
        ),
      );
  }

  await db.insert(clientContacts).values({
    clientId,
    type,
    value: value.trim(),
    label: label || null,
    isPrimary,
  });

  revalidatePath(`/clients/${clientId}`);
  return {};
}

export async function deleteContactAction(formData: FormData) {
  "use server";
  await verifySession();
  const clientId = formValue(formData, "clientId");
  const contactId = formValue(formData, "contactId");
  if (!clientId || !contactId) return;
  await db
    .delete(clientContacts)
    .where(
      and(
        eq(clientContacts.id, contactId),
        eq(clientContacts.clientId, clientId),
      ),
    );
  revalidatePath(`/clients/${clientId}`);
}

export async function setPrimaryContactAction(formData: FormData) {
  "use server";
  await verifySession();
  const clientId = formValue(formData, "clientId");
  const contactId = formValue(formData, "contactId");
  if (!clientId || !contactId) return;

  const rows = await db
    .select({ type: clientContacts.type })
    .from(clientContacts)
    .where(
      and(
        eq(clientContacts.id, contactId),
        eq(clientContacts.clientId, clientId),
      ),
    )
    .limit(1);

  const type = rows[0]?.type;
  if (!type) return;

  await db
    .update(clientContacts)
    .set({ isPrimary: false })
    .where(
      and(
        eq(clientContacts.clientId, clientId),
        eq(clientContacts.type, type),
      ),
    );

  await db
    .update(clientContacts)
    .set({ isPrimary: true })
    .where(eq(clientContacts.id, contactId));

  revalidatePath(`/clients/${clientId}`);
}
