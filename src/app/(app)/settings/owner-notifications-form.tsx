"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import {
  createOwnerNotificationAction,
  type OwnerNotificationFormState,
} from "@/lib/actions/owner-notifications";

type Values = { type: "email" | "phone"; value: string; label: string };
const emptyValues: Values = { type: "email", value: "", label: "" };

export function AddOwnerNotificationForm() {
  const [values, setValues] = useState<Values>(emptyValues);
  const [state, setState] = useState<OwnerNotificationFormState | undefined>();
  const [pending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createOwnerNotificationAction(undefined, formData);
      setState(result);
      const ok =
        !result?.error &&
        (!result?.fieldErrors ||
          Object.keys(result.fieldErrors).length === 0);
      if (ok) setValues(emptyValues);
    });
  }

  return (
    <form action={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[140px_1fr_200px]">
        <Field label="Type" htmlFor="type" error={state?.fieldErrors?.type}>
          <Select
            id="type"
            name="type"
            value={values.type}
            onChange={(e) =>
              setValues((v) => ({
                ...v,
                type: (e.target as HTMLSelectElement).value as
                  | "email"
                  | "phone",
              }))
            }
            disabled={pending}
          >
            <option value="email">Email</option>
            <option value="phone">Phone</option>
          </Select>
        </Field>
        <Field label="Value" htmlFor="value" error={state?.fieldErrors?.value}>
          <Input
            id="value"
            name="value"
            value={values.value}
            onChange={(e) =>
              setValues((v) => ({ ...v, value: e.target.value }))
            }
            placeholder={
              values.type === "email" ? "owner@example.com" : "+251912345678"
            }
            required
            disabled={pending}
          />
        </Field>
        <Field label="Label" htmlFor="label" error={state?.fieldErrors?.label}>
          <Input
            id="label"
            name="label"
            value={values.label}
            onChange={(e) =>
              setValues((v) => ({ ...v, label: e.target.value }))
            }
            placeholder="Optional"
            disabled={pending}
          />
        </Field>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add recipient"}
        </Button>
      </div>
    </form>
  );
}
