import Link from "next/link";
import type { ReactNode } from "react";

import { SidebarNav } from "./sidebar-nav";
import { logoutAction } from "@/lib/actions/auth";

export function AppShell({
  admin,
  children,
}: {
  admin: { email: string };
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen grid-cols-[240px_1fr] bg-[var(--color-background)]">
      <aside className="flex flex-col gap-8 border-r border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-7">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 px-1 text-[var(--color-foreground)]"
        >
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--color-accent)]"
          />
          <span className="font-display text-xl tracking-tight">SubTrack</span>
        </Link>

        <SidebarNav />

        <div className="mt-auto flex flex-col gap-3 border-t border-[var(--color-border)] pt-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] uppercase tracking-wide text-[var(--color-foreground-subtle)]">
              Signed in
            </span>
            <span className="truncate text-xs text-[var(--color-foreground-muted)]">
              {admin.email}
            </span>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium text-[var(--color-foreground-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-foreground)]"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex flex-col">
        <main className="flex-1 px-8 py-10">
          <div className="mx-auto w-full max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
