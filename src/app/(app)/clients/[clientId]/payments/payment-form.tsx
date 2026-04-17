"use client";

import { useActionState, useState } from "react";

import { Button, LinkButton } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  recordPaymentAction,
  updatePaymentAction,
  type PaymentEditFormState,
  type PaymentFormState,
} from "@/lib/actions/payments";

type CreateDefaults = {
  amountEtb: string;
  paidAt: string;
  periodStart: string;
  periodEnd: string;
  method: string;
  notes: string;
};

type EditDefaults = {
  amountEtb: string;
  paidAt: string;
  method: string;
  notes: string;
};

type Mode =
  | { mode: "create"; clientId: string; subscriptionId: string; defaults: CreateDefaults }
  | { mode: "edit"; clientId: string; paymentId: string; defaults: EditDefaults };

export function PaymentForm(props: Mode) {
  if (props.mode === "create") {
    return <CreateForm {...props} />;
  }
  return <EditForm {...props} />;
}

function CreateForm(props: {
  clientId: string;
  subscriptionId: string;
  defaults: CreateDefaults;
}) {
  const [values, setValues] = useState<CreateDefaults>(props.defaults);
  const onChange =
    (field: keyof CreateDefaults) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) =>
      setValues((v) => ({ ...v, [field]: e.target.value }));

  const action = recordPaymentAction.bind(
    null,
    props.clientId,
    props.subscriptionId,
  );
  const [state, formAction, pending] = useActionState<
    PaymentFormState | undefined,
    FormData
  >(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Amount (ETB)"
          htmlFor="amountEtb"
          error={state?.fieldErrors?.amountEtb}
        >
          <Input
            id="amountEtb"
            name="amountEtb"
            inputMode="decimal"
            value={values.amountEtb}
            onChange={onChange("amountEtb")}
            placeholder="0.00"
            required
            disabled={pending}
          />
        </Field>
        <Field
          label="Paid on"
          htmlFor="paidAt"
          error={state?.fieldErrors?.paidAt}
        >
          <Input
            id="paidAt"
            name="paidAt"
            type="date"
            value={values.paidAt}
            onChange={onChange("paidAt")}
            required
            disabled={pending}
          />
        </Field>
        <Field
          label="Period start"
          htmlFor="periodStart"
          error={state?.fieldErrors?.periodStart}
        >
          <Input
            id="periodStart"
            name="periodStart"
            type="date"
            value={values.periodStart}
            onChange={onChange("periodStart")}
            required
            disabled={pending}
          />
        </Field>
        <Field
          label="Period end"
          htmlFor="periodEnd"
          error={state?.fieldErrors?.periodEnd}
          hint="End of the period covered by this payment. Next due advances one cycle past this."
        >
          <Input
            id="periodEnd"
            name="periodEnd"
            type="date"
            value={values.periodEnd}
            onChange={onChange("periodEnd")}
            required
            disabled={pending}
          />
        </Field>
      </div>

      <Field
        label="Method"
        htmlFor="method"
        error={state?.fieldErrors?.method}
        hint="Optional — e.g. CBE transfer, Telebirr, cash."
      >
        <Input
          id="method"
          name="method"
          value={values.method}
          onChange={onChange("method")}
          disabled={pending}
        />
      </Field>

      <Field label="Notes" htmlFor="notes" error={state?.fieldErrors?.notes}>
        <Textarea
          id="notes"
          name="notes"
          value={values.notes}
          onChange={onChange("notes")}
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

      <div className="flex items-center justify-end gap-2 pt-2">
        <LinkButton variant="ghost" href={`/clients/${props.clientId}`}>
          Cancel
        </LinkButton>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Record payment"}
        </Button>
      </div>
    </form>
  );
}

function EditForm(props: {
  clientId: string;
  paymentId: string;
  defaults: EditDefaults;
}) {
  const [values, setValues] = useState<EditDefaults>(props.defaults);
  const onChange =
    (field: keyof EditDefaults) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValues((v) => ({ ...v, [field]: e.target.value }));

  const action = updatePaymentAction.bind(
    null,
    props.clientId,
    props.paymentId,
  );
  const [state, formAction, pending] = useActionState<
    PaymentEditFormState | undefined,
    FormData
  >(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Amount (ETB)"
          htmlFor="amountEtb"
          error={state?.fieldErrors?.amountEtb}
        >
          <Input
            id="amountEtb"
            name="amountEtb"
            inputMode="decimal"
            value={values.amountEtb}
            onChange={onChange("amountEtb")}
            required
            disabled={pending}
          />
        </Field>
        <Field
          label="Paid on"
          htmlFor="paidAt"
          error={state?.fieldErrors?.paidAt}
        >
          <Input
            id="paidAt"
            name="paidAt"
            type="date"
            value={values.paidAt}
            onChange={onChange("paidAt")}
            required
            disabled={pending}
          />
        </Field>
      </div>

      <Field
        label="Method"
        htmlFor="method"
        error={state?.fieldErrors?.method}
      >
        <Input
          id="method"
          name="method"
          value={values.method}
          onChange={onChange("method")}
          disabled={pending}
        />
      </Field>

      <Field label="Notes" htmlFor="notes" error={state?.fieldErrors?.notes}>
        <Textarea
          id="notes"
          name="notes"
          value={values.notes}
          onChange={onChange("notes")}
          rows={3}
          disabled={pending}
        />
      </Field>

      <p className="text-xs text-[var(--color-foreground-subtle)]">
        Period dates can&apos;t be edited. Delete and re-record the payment if
        the covered period was wrong.
      </p>

      {state?.error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] px-3 py-2 text-sm text-[var(--color-danger)]"
        >
          {state.error}
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2 pt-2">
        <LinkButton variant="ghost" href={`/clients/${props.clientId}`}>
          Cancel
        </LinkButton>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
