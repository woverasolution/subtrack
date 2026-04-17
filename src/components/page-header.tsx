import Link from "next/link";
import type { ReactNode } from "react";

export type Crumb = { href?: string; label: string };

export function PageHeader({
  title,
  description,
  crumbs,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  crumbs?: Crumb[];
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 pb-8">
      {crumbs && crumbs.length > 0 ? (
        <nav className="flex items-center gap-1.5 text-xs text-[var(--color-foreground-subtle)]">
          {crumbs.map((crumb, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="transition-colors hover:text-[var(--color-foreground)]"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-[var(--color-foreground-muted)]">
                  {crumb.label}
                </span>
              )}
              {i < crumbs.length - 1 ? <span>/</span> : null}
            </span>
          ))}
        </nav>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-3xl leading-tight tracking-tight">
            {title}
          </h1>
          {description ? (
            <p className="max-w-xl text-sm leading-relaxed text-[var(--color-foreground-muted)]">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="flex items-center gap-2">{action}</div> : null}
      </div>
    </header>
  );
}
