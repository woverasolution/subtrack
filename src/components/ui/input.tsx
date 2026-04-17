import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

const fieldBase =
  "w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] " +
  "text-[var(--color-foreground)] placeholder:text-[var(--color-foreground-subtle)] " +
  "transition-colors focus:border-[var(--color-accent)] focus:outline-none " +
  "disabled:cursor-not-allowed disabled:bg-[var(--color-surface-muted)]";

export function Input({
  className,
  type = "text",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type={type}
      className={cn(fieldBase, "h-10 px-3 text-sm", className)}
      {...props}
    />
  );
}

export function Textarea({
  className,
  rows = 4,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={rows}
      className={cn(fieldBase, "px-3 py-2 text-sm leading-6", className)}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: InputHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...(props as React.SelectHTMLAttributes<HTMLSelectElement>)}
      className={cn(fieldBase, "h-10 px-3 text-sm", className)}
    >
      {children}
    </select>
  );
}
