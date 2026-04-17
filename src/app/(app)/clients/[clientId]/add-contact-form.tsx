"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import {
  addContactAction,
  type ContactFormState,
} from "@/lib/actions/contacts";

type Values = {
  type: "email" | "phone";
  value: string;
  label: string;
  isPrimary: boolean;
};

const emptyValues: Values = {
  type: "email",
  value: "",
  label: "",
  isPrimary: false,
};

export function AddContactForm({ clientId }: { clientId: string }) {
  const [state, setState] = useState<ContactFormState | undefined>();
  const [values, setValues] = useState<Values>(emptyValues);
  const [pending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await addContactAction(clientId, undefined, formData);
      setState(result);
      const ok =
        !result?.error &&
        (!result?.fieldErrors ||
          Object.keys(result.fieldErrors).length === 0);
      if (ok) setValues(emptyValues);
    });
  }

  return (
    <form
      action={onSubmit}
      className="grid grid-cols-1 gap-3 sm:grid-cols-[130px_1fr_160px_auto]"
      noValidate
    >
      <Field label="Type" htmlFor="type">
        <Select
          id="type"
          name="type"
          value={values.type}
          onChange={(e) =>
            setValues((v) => ({
              ...v,
              type: (e.target as HTMLSelectElement).value as "email" | "phone",
            }))
          }
          disabled={pending}
        >
          <option value="email">Email</option>
          <option value="phone">Phone</option>
        </Select>
      </Field>
      <Field
        label="Value"
        htmlFor="value"
        error={state?.fieldErrors?.value}
      >
        <Input
          id="value"
          name="value"
          value={values.value}
          onChange={(e) =>
            setValues((v) => ({ ...v, value: e.target.value }))
          }
          placeholder="name@example.com or +2519…"
          required
          disabled={pending}
        />
      </Field>
      <Field
        label="Label"
        htmlFor="label"
        error={state?.fieldErrors?.label}
      >
        <Input
          id="label"
          name="label"
          value={values.label}
          onChange={(e) =>
            setValues((v) => ({ ...v, label: e.target.value }))
          }
          placeholder="Billing, CEO…"
          disabled={pending}
        />
      </Field>
      <div className="flex items-end gap-2">
        <label className="flex h-10 items-center gap-1.5 text-xs text-[var(--color-foreground-muted)]">
          <input
            type="checkbox"
            name="isPrimary"
            checked={values.isPrimary}
            onChange={(e) =>
              setValues((v) => ({ ...v, isPrimary: e.target.checked }))
            }
            disabled={pending}
            className="h-3.5 w-3.5 accent-[var(--color-accent)]"
          />
          Primary
        </label>
        <Button type="submit" size="md" disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </Button>
      </div>
    </form>
  );
}
