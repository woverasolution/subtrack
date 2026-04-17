"use client";

import type { ButtonHTMLAttributes, MouseEvent } from "react";

import { cn } from "@/lib/cn";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  message: string;
};

export function ConfirmSubmit({
  message,
  className,
  onClick,
  children,
  ...props
}: Props) {
  function handle(event: MouseEvent<HTMLButtonElement>) {
    if (!window.confirm(message)) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      type="submit"
      onClick={handle}
      className={cn(
        "inline-flex h-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] px-3 text-xs font-medium text-[var(--color-danger)] transition-colors hover:bg-[var(--color-danger)] hover:text-white",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
