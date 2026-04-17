"use client";

import { useActionState, useState } from "react";

import { Button, LinkButton } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  createClientAction,
  updateClientAction,
  type ClientFormState,
} from "@/lib/actions/clients";

type Defaults = {
  name: string;
  companyName: string | null;
  notes: string | null;
};

type Mode =
  | { mode: "create" }
  | { mode: "edit"; clientId: string; defaults: Defaults };

type Values = { name: string; companyName: string; notes: string };

export function ClientForm(props: Mode) {
  const action =
    props.mode === "create"
      ? createClientAction
      : updateClientAction.bind(null, props.clientId);

  const [state, formAction, pending] = useActionState<
    ClientFormState | undefined,
    FormData
  >(action, undefined);

  const initial: Values =
    props.mode === "edit"
      ? {
          name: props.defaults.name,
          companyName: props.defaults.companyName ?? "",
          notes: props.defaults.notes ?? "",
        }
      : { name: "", companyName: "", notes: "" };

  const [values, setValues] = useState<Values>(initial);
  const onChange =
    (field: keyof Values) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValues((v) => ({ ...v, [field]: e.target.value }));

  const cancelHref =
    props.mode === "edit" ? `/clients/${props.clientId}` : "/clients";

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field
          label="Contact name"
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
          label="Company"
          htmlFor="companyName"
          hint="Optional"
          error={state?.fieldErrors?.companyName}
        >
          <Input
            id="companyName"
            name="companyName"
            value={values.companyName}
            onChange={onChange("companyName")}
            placeholder="e.g. Awash Bank"
            disabled={pending}
          />
        </Field>
      </div>

      <Field
        label="Internal notes"
        htmlFor="notes"
        hint="Only visible to the owners — never shown to the client."
        error={state?.fieldErrors?.notes}
      >
        <Textarea
          id="notes"
          name="notes"
          rows={3}
          value={values.notes}
          onChange={onChange("notes")}
          disabled={pending}
        />
      </Field>

      {state?.error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] px-3 py-2 text-sm text-[var(--color-danger)]"
        >
          {state.error}
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2">
        <LinkButton variant="ghost" href={cancelHref}>
          Cancel
        </LinkButton>
        <Button type="submit" disabled={pending}>
          {pending
            ? "Saving…"
            : props.mode === "create"
              ? "Create client"
              : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
