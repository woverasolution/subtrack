import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

type Tone = "neutral" | "success" | "warning" | "danger" | "accent";

const tones: Record<Tone, string> = {
  neutral:
    "bg-[var(--color-surface-muted)] text-[var(--color-foreground-muted)] border-[var(--color-border)]",
  success:
    "bg-[var(--color-success-soft)] text-[var(--color-success)] border-transparent",
  warning:
    "bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-transparent",
  danger:
    "bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-transparent",
  accent:
    "bg-[var(--color-accent-soft)] text-[var(--color-accent-hover)] border-transparent",
};

export function Badge({
  className,
  tone = "neutral",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
