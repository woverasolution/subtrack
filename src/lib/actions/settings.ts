"use server";

import { revalidatePath } from "next/cache";

import { verifySession } from "@/lib/dal";
import { updateGracePeriodDays } from "@/lib/settings";
import { appSettingsSchema } from "@/lib/validation";

import { flattenIssues, formValue } from "./helpers";
import type { FormState } from "./types";

export type SettingsFormState = FormState<"gracePeriodDays"> & {
  ok?: boolean;
};

export async function updateSettingsAction(
  _prev: SettingsFormState | undefined,
  formData: FormData,
): Promise<SettingsFormState> {
  await verifySession();

  const parsed = appSettingsSchema.safeParse({
    gracePeriodDays: formValue(formData, "gracePeriodDays"),
  });
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  await updateGracePeriodDays(parsed.data.gracePeriodDays);

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { ok: true };
}
