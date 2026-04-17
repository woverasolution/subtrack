"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { reminderLogs } from "@/db/schema";
import { getAdmin } from "@/lib/dal";
import { getSmsStatus } from "@/lib/sms";

export type RefreshSmsStatusState =
  | { status: "idle" }
  | { status: "ok"; providerStatus: string }
  | { status: "error"; message: string };

export async function refreshSmsStatusAction(
  _prev: RefreshSmsStatusState | undefined,
  formData: FormData,
): Promise<RefreshSmsStatusState> {
  await getAdmin();

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { status: "error", message: "Missing reminder log id." };
  }

  const [row] = await db
    .select({
      providerMessageId: reminderLogs.providerMessageId,
    })
    .from(reminderLogs)
    .where(and(eq(reminderLogs.id, id), eq(reminderLogs.channel, "sms")))
    .limit(1);

  if (!row) {
    return { status: "error", message: "Reminder log not found." };
  }
  if (!row.providerMessageId) {
    return {
      status: "error",
      message:
        "No AfroMessage message id on this row — nothing to refresh.",
    };
  }

  const result = await getSmsStatus(row.providerMessageId);
  if (!result.ok) {
    return { status: "error", message: result.error };
  }

  const description = result.description
    ? `${result.status} — ${result.description}`
    : result.status;

  await db
    .update(reminderLogs)
    .set({
      providerStatus: description,
      providerStatusCheckedAt: new Date(),
    })
    .where(eq(reminderLogs.id, id));

  revalidatePath("/sms");
  return { status: "ok", providerStatus: description };
}
