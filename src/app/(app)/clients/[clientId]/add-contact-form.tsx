"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  addContactAction,
  type ContactFormState,
} from "@/lib/actions/contacts";

type Values = {
  name: string;
  role: string;
  email: string;
  phone: string;
  isPrimary: boolean;
};

const emptyValues: Values = {
  name: "",
  role: "",
  email: "",
  phone: "",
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

  const onChange =
    (field: keyof Omit<Values, "isPrimary">) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setValues((v) => ({ ...v, [field]: e.target.value }));

  return (
    <form action={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          label="Name"
          htmlFor="name"
          error={state?.fieldErrors?.name}
        >
          <Input
            id="name"
            name="name"
            value={values.name}
            onChange={onChange("name")}
            placeholder="e.g. Selam Tadesse"
            required
            disabled={pending}
          />
        </Field>
        <Field
          label="Role"
          htmlFor="role"
          hint="Optional"
          error={state?.fieldErrors?.role}
        >
          <Input
            id="role"
            name="role"
            value={values.role}
            onChange={onChange("role")}
            placeholder="Billing, CEO…"
            disabled={pending}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          label="Email"
          htmlFor="email"
          error={state?.fieldErrors?.email}
        >
          <Input
            id="email"
            name="email"
            type="email"
            value={values.email}
            onChange={onChange("email")}
            placeholder="name@example.com"
            disabled={pending}
          />
        </Field>
        <Field
          label="Phone"
          htmlFor="phone"
          error={state?.fieldErrors?.phone}
        >
          <Input
            id="phone"
            name="phone"
            value={values.phone}
            onChange={onChange("phone")}
            placeholder="+2519…"
            disabled={pending}
          />
        </Field>
      </div>
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-1.5 text-xs text-[var(--color-foreground-muted)]">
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
          Primary contact
        </label>
        <Button type="submit" size="md" disabled={pending}>
          {pending ? "Adding…" : "Add contact"}
        </Button>
      </div>
    </form>
  );
}
