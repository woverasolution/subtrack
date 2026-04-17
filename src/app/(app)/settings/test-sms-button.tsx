"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import {
  sendTestSmsAction,
  type TestSmsState,
} from "@/lib/actions/sms-test";

export function TestSmsButton() {
  const [state, formAction, pending] = useActionState<
    TestSmsState | undefined,
    FormData
  >(sendTestSmsAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Sending…" : "Send test SMS"}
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
