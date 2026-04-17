"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { clientContacts } from "@/db/schema";
import { verifySession } from "@/lib/dal";
import { contactSchema } from "@/lib/validation";

import { flattenIssues, formValue } from "./helpers";
import type { FormState } from "./types";

export type ContactFormState = FormState<
  "name" | "role" | "email" | "phone"
>;

function readContactForm(fd: FormData) {
  return {
    name: formValue(fd, "name"),
    role: formValue(fd, "role"),
    email: formValue(fd, "email"),
    phone: formValue(fd, "phone"),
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

  const { name, role, email, phone, isPrimary } = parsed.data;

  if (isPrimary) {
    await db
      .update(clientContacts)
      .set({ isPrimary: false })
      .where(eq(clientContacts.clientId, clientId));
  }

  await db.insert(clientContacts).values({
    clientId,
    name: name.trim(),
    role: role ? role.trim() : null,
    email: email ? email.trim() : null,
    phone: phone ? phone.trim() : null,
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

  await db
    .update(clientContacts)
    .set({ isPrimary: false })
    .where(eq(clientContacts.clientId, clientId));

  await db
    .update(clientContacts)
    .set({ isPrimary: true })
    .where(
      and(
        eq(clientContacts.id, contactId),
        eq(clientContacts.clientId, clientId),
      ),
    );

  revalidatePath(`/clients/${clientId}`);
}
