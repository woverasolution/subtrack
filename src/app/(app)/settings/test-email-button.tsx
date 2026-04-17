"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import {
  sendTestEmailAction,
  type TestEmailState,
} from "@/lib/actions/email-test";

export function TestEmailButton() {
  const [state, formAction, pending] = useActionState<
    TestEmailState | undefined,
    FormData
  >(sendTestEmailAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Sending…" : "Send test email"}
        </Button>
        {state?.status === "ok" ? (
          <span className="text-xs text-[var(--color-foreground-muted)]">
            Sent to {state.to} · id {state.messageId}
          </span>
        ) : null}
      </div>
      {state?.status === "error" ? (
        <p
          role="alert"
          className="rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]"
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
