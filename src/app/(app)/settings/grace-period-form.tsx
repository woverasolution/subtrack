"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  updateSettingsAction,
  type SettingsFormState,
} from "@/lib/actions/settings";

export function GracePeriodForm({ defaultValue }: { defaultValue: number }) {
  const [gracePeriodDays, setGracePeriodDays] = useState(String(defaultValue));
  const [state, formAction, pending] = useActionState<
    SettingsFormState | undefined,
    FormData
  >(updateSettingsAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <Field
        label="Grace period (days)"
        htmlFor="gracePeriodDays"
        error={state?.fieldErrors?.gracePeriodDays}
        hint="How long after a missed renewal before a subscription flips to pending discontinuation."
      >
        <Input
          id="gracePeriodDays"
          name="gracePeriodDays"
          inputMode="numeric"
          value={gracePeriodDays}
          onChange={(e) => setGracePeriodDays(e.target.value)}
          required
          disabled={pending}
          className="max-w-[160px]"
        />
      </Field>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {state?.ok ? (
          <span className="text-xs text-[var(--color-success,var(--color-foreground-muted))]">
            Saved.
          </span>
        ) : null}
      </div>
    </form>
  );
}
