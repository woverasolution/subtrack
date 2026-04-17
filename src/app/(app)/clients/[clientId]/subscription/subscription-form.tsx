"use client";

import { useActionState, useMemo, useState } from "react";

import { Button, LinkButton } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import type { BillingCycle } from "@/db/schema";
import {
  assignSubscriptionAction,
  updateSubscriptionAction,
  type SubscriptionFormState,
} from "@/lib/actions/subscriptions";
import {
  computePeriodEnd,
  cycleOptions,
  todayIso,
} from "@/lib/billing";
import { formatDate, formatEtb } from "@/lib/format";

export type TierOption = {
  id: string;
  name: string;
  productId: string;
  productName: string;
  priceMonthly: string;
  priceQuarterly: string;
  priceBiannual: string;
  priceAnnual: string;
};

type Defaults = {
  tierId: string;
  billingCycle: BillingCycle;
  startDate: string;
};

type Mode =
  | { mode: "assign"; clientId: string }
  | {
      mode: "edit";
      clientId: string;
      subscriptionId: string;
      defaults: Defaults;
    };

export function SubscriptionForm(
  props: Mode & {
    tiers: TierOption[];
  },
) {
  const { tiers } = props;
  const initial: Defaults =
    props.mode === "edit"
      ? props.defaults
      : {
          tierId: tiers[0]?.id ?? "",
          billingCycle: "monthly",
          startDate: todayIso(),
        };

  const [tierId, setTierId] = useState(initial.tierId);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    initial.billingCycle,
  );
  const [startDate, setStartDate] = useState(initial.startDate);

  const action =
    props.mode === "assign"
      ? assignSubscriptionAction.bind(null, props.clientId)
      : updateSubscriptionAction.bind(
          null,
          props.clientId,
          props.subscriptionId,
        );

  const [state, formAction, pending] = useActionState<
    SubscriptionFormState | undefined,
    FormData
  >(action, undefined);

  const selectedTier = useMemo(
    () => tiers.find((t) => t.id === tierId),
    [tierId, tiers],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, { productName: string; tiers: TierOption[] }>();
    for (const t of tiers) {
      if (!map.has(t.productId))
        map.set(t.productId, { productName: t.productName, tiers: [] });
      map.get(t.productId)!.tiers.push(t);
    }
    return Array.from(map.values());
  }, [tiers]);

  const priceForSelected = selectedTier
    ? pickPrice(selectedTier, billingCycle)
    : null;

  const computedEnd = useMemo(() => {
    try {
      return computePeriodEnd(startDate, billingCycle);
    } catch {
      return null;
    }
  }, [startDate, billingCycle]);

  if (tiers.length === 0) {
    return (
      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-4 py-6 text-sm text-[var(--color-foreground-muted)]">
        No tiers exist yet. Create a product with at least one tier before
        assigning a subscription.{" "}
        <LinkButton
          size="sm"
          variant="secondary"
          href="/products/new"
          className="ml-2"
        >
          New product
        </LinkButton>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <Field label="Tier" htmlFor="tierId" error={state?.fieldErrors?.tierId}>
        <Select
          id="tierId"
          name="tierId"
          value={tierId}
          onChange={(e) =>
            setTierId((e.target as HTMLSelectElement).value)
          }
          disabled={pending}
        >
          {grouped.map((g) => (
            <optgroup key={g.productName} label={g.productName}>
              {g.tiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </Field>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field
          label="Billing cycle"
          htmlFor="billingCycle"
          error={state?.fieldErrors?.billingCycle}
        >
          <Select
            id="billingCycle"
            name="billingCycle"
            value={billingCycle}
            onChange={(e) =>
              setBillingCycle(
                (e.target as HTMLSelectElement).value as BillingCycle,
              )
            }
            disabled={pending}
          >
            {cycleOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Start date"
          htmlFor="startDate"
          error={state?.fieldErrors?.startDate}
        >
          <Input
            id="startDate"
            name="startDate"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            disabled={pending}
            required
          />
        </Field>
      </div>

      <div className="flex flex-col gap-1 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface-muted)] px-4 py-3 text-sm">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[var(--color-foreground-muted)]">Price</span>
          <span className="font-medium">
            {priceForSelected ? formatEtb(priceForSelected) : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[var(--color-foreground-muted)]">
            Next due
          </span>
          <span className="font-medium">
            {computedEnd ? formatDate(computedEnd) : "—"}
          </span>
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

      <div className="flex items-center justify-end gap-2">
        <LinkButton variant="ghost" href={`/clients/${props.clientId}`}>
          Cancel
        </LinkButton>
        <Button type="submit" disabled={pending}>
          {pending
            ? "Saving…"
            : props.mode === "assign"
              ? "Assign subscription"
              : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

function pickPrice(tier: TierOption, cycle: BillingCycle): string {
  switch (cycle) {
    case "monthly":
      return tier.priceMonthly;
    case "quarterly":
      return tier.priceQuarterly;
    case "biannual":
      return tier.priceBiannual;
    case "annual":
      return tier.priceAnnual;
  }
}
