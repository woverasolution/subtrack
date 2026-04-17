"use client";

import { useActionState, useState } from "react";

import { LinkButton } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  createTierAction,
  updateTierAction,
  type TierFormState,
} from "@/lib/actions/tiers";

type Defaults = {
  name: string;
  priceMonthly: string;
  priceQuarterly: string;
  priceBiannual: string;
  priceAnnual: string;
};

type Mode =
  | { mode: "create"; productId: string }
  | { mode: "edit"; productId: string; tierId: string; defaults: Defaults };

const emptyDefaults: Defaults = {
  name: "",
  priceMonthly: "",
  priceQuarterly: "",
  priceBiannual: "",
  priceAnnual: "",
};

export function TierForm(props: Mode) {
  const action =
    props.mode === "create"
      ? createTierAction.bind(null, props.productId)
      : updateTierAction.bind(null, props.productId, props.tierId);

  const [state, formAction, pending] = useActionState<
    TierFormState | undefined,
    FormData
  >(action, undefined);

  const defaults = props.mode === "edit" ? props.defaults : emptyDefaults;
  const [values, setValues] = useState<Defaults>(defaults);
  const onChange =
    (field: keyof Defaults) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setValues((v) => ({ ...v, [field]: e.target.value }));

  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      <Field label="Tier name" htmlFor="name" error={state?.fieldErrors?.name}>
        <Input
          id="name"
          name="name"
          value={values.name}
          onChange={onChange("name")}
          placeholder="e.g. Pro"
          required
          disabled={pending}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-[var(--color-foreground-muted)]">
          Prices (ETB)
        </span>
        <p className="text-xs text-[var(--color-foreground-subtle)]">
          Set the total charged for each cycle. No discounts are derived
          automatically — what you enter is what the client pays.
        </p>
        <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Monthly"
            htmlFor="priceMonthly"
            error={state?.fieldErrors?.priceMonthly}
          >
            <Input
              id="priceMonthly"
              name="priceMonthly"
              inputMode="decimal"
              value={values.priceMonthly}
              onChange={onChange("priceMonthly")}
              placeholder="0.00"
              required
              disabled={pending}
            />
          </Field>
          <Field
            label="Quarterly"
            htmlFor="priceQuarterly"
            error={state?.fieldErrors?.priceQuarterly}
          >
            <Input
              id="priceQuarterly"
              name="priceQuarterly"
              inputMode="decimal"
              value={values.priceQuarterly}
              onChange={onChange("priceQuarterly")}
              placeholder="0.00"
              required
              disabled={pending}
            />
          </Field>
          <Field
            label="Biannual"
            htmlFor="priceBiannual"
            error={state?.fieldErrors?.priceBiannual}
          >
            <Input
              id="priceBiannual"
              name="priceBiannual"
              inputMode="decimal"
              value={values.priceBiannual}
              onChange={onChange("priceBiannual")}
              placeholder="0.00"
              required
              disabled={pending}
            />
          </Field>
          <Field
            label="Annual"
            htmlFor="priceAnnual"
            error={state?.fieldErrors?.priceAnnual}
          >
            <Input
              id="priceAnnual"
              name="priceAnnual"
              inputMode="decimal"
              value={values.priceAnnual}
              onChange={onChange("priceAnnual")}
              placeholder="0.00"
              required
              disabled={pending}
            />
          </Field>
        </div>
      </div>

      {state?.error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] px-3 py-2 text-sm text-[var(--color-danger)]"
        >
          {state.error}
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2 pt-2">
        <LinkButton
          variant="ghost"
          href={`/products/${props.productId}`}
        >
          Cancel
        </LinkButton>
        <Button type="submit" disabled={pending}>
          {pending
            ? "Saving…"
            : props.mode === "create"
              ? "Create tier"
              : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
