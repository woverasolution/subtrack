"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  createProductAction,
  updateProductAction,
  type ProductFormState,
} from "@/lib/actions/products";

type Mode =
  | { mode: "create" }
  | { mode: "edit"; productId: string; defaults: { name: string; description: string | null } };

type Values = { name: string; description: string };

export function ProductForm(props: Mode) {
  const action =
    props.mode === "create"
      ? createProductAction
      : updateProductAction.bind(null, props.productId);

  const [state, formAction, pending] = useActionState<
    ProductFormState | undefined,
    FormData
  >(action, undefined);

  const initial: Values =
    props.mode === "edit"
      ? {
          name: props.defaults.name,
          description: props.defaults.description ?? "",
        }
      : { name: "", description: "" };

  const [values, setValues] = useState<Values>(initial);
  const onChange =
    (field: keyof Values) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValues((v) => ({ ...v, [field]: e.target.value }));

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <Field label="Name" htmlFor="name" error={state?.fieldErrors?.name}>
        <Input
          id="name"
          name="name"
          value={values.name}
          onChange={onChange("name")}
          placeholder="e.g. Wovera CRM"
          required
          disabled={pending}
        />
      </Field>

      <Field
        label="Description"
        htmlFor="description"
        hint="Optional — shown to internal team only."
        error={state?.fieldErrors?.description}
      >
        <Textarea
          id="description"
          name="description"
          value={values.description}
          onChange={onChange("description")}
          rows={3}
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
        <Link
          href={props.mode === "edit" ? `/products/${props.productId}` : "/products"}
          className="inline-flex h-10 items-center justify-center rounded-[var(--radius-md)] px-4 text-sm font-medium text-[var(--color-foreground-muted)] hover:text-[var(--color-foreground)]"
        >
          Cancel
        </Link>
        <Button type="submit" disabled={pending}>
          {pending
            ? "Saving…"
            : props.mode === "create"
              ? "Create product"
              : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
