"use client";

import { useActionState } from "react";

import {
  refreshSmsStatusAction,
  type RefreshSmsStatusState,
} from "@/lib/actions/sms-status";

export function RefreshStatusButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState<
    RefreshSmsStatusState | undefined,
    FormData
  >(refreshSmsStatusAction, undefined);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-[var(--radius-md)] px-2 py-1 text-[11px] text-[var(--color-foreground-muted)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-accent-hover)] disabled:opacity-50"
      >
        {pending ? "Refreshing…" : "Refresh"}
      </button>
      {state?.status === "error" ? (
        <span className="text-[11px] text-[var(--color-danger)]">
          {state.message}
        </span>
      ) : null}
    </form>
  );
}
