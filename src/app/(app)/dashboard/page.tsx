import Link from "next/link";
import { asc, eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { db } from "@/db";
import { clients, products, subscriptions, tiers } from "@/db/schema";
import { cycleLabels } from "@/lib/billing";
import { formatDate } from "@/lib/format";
import { getGracePeriodDays } from "@/lib/settings";
import {
  deriveStatus,
  statusLabel,
  statusTone,
  type DisplayStatus,
} from "@/lib/subscription-status";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const rows = await db
    .select({
      id: subscriptions.id,
      clientId: subscriptions.clientId,
      clientName: clients.name,
      companyName: clients.companyName,
      tierName: tiers.name,
      productName: products.name,
      billingCycle: subscriptions.billingCycle,
      status: subscriptions.status,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
    })
    .from(subscriptions)
    .innerJoin(clients, eq(clients.id, subscriptions.clientId))
    .innerJoin(tiers, eq(tiers.id, subscriptions.tierId))
    .innerJoin(products, eq(products.id, tiers.productId))
    .orderBy(asc(subscriptions.currentPeriodEnd));

  const graceDays = await getGracePeriodDays();
  const enriched = rows.map((row) => ({
    ...row,
    display: deriveStatus(row, graceDays),
  }));

  const counts: Record<DisplayStatus, number> = {
    active: 0,
    due_soon: 0,
    in_grace: 0,
    pending_discontinuation: 0,
    discontinued: 0,
  };
  for (const row of enriched) counts[row.display] += 1;

  const activeLikeCount =
    counts.active + counts.due_soon + counts.in_grace + counts.pending_discontinuation;
  const needsAction = enriched.filter(
    (r) =>
      r.display === "in_grace" ||
      r.display === "pending_discontinuation" ||
      r.display === "due_soon",
  );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Dashboard"
        description="At-a-glance view of every subscription — who&apos;s active, who renews soon, and who needs attention."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Metric
          label="Active"
          value={activeLikeCount}
          hint={`${counts.discontinued} discontinued`}
        />
        <Metric
          label="Due soon"
          value={counts.due_soon}
          hint="Next 5 days"
          tone="warning"
        />
        <Metric
          label="Needs action"
          value={counts.in_grace + counts.pending_discontinuation}
          hint={`${counts.pending_discontinuation} past grace`}
          tone="danger"
        />
      </div>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl tracking-tight">
            Needs attention
          </h2>
          <span className="text-xs text-[var(--color-foreground-subtle)]">
            {needsAction.length}{" "}
            {needsAction.length === 1 ? "subscription" : "subscriptions"}
          </span>
        </div>

        {needsAction.length === 0 ? (
          <Card>
            <CardBody className="px-6 py-10 text-center">
              <p className="text-sm text-[var(--color-foreground-muted)]">
                Everything is current. No renewals due in the next 5 days.
              </p>
            </CardBody>
          </Card>
        ) : (
          <Card>
            <CardBody className="p-0">
              <ul className="divide-y divide-[var(--color-border)]">
                {needsAction.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={`/clients/${row.clientId}`}
                      className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[var(--color-surface-muted)]"
                    >
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate font-medium text-[var(--color-foreground)]">
                          {row.clientName}
                          {row.companyName ? (
                            <span className="text-[var(--color-foreground-subtle)]">
                              {" "}
                              · {row.companyName}
                            </span>
                          ) : null}
                        </span>
                        <span className="text-xs text-[var(--color-foreground-muted)]">
                          {row.productName} · {row.tierName} ·{" "}
                          {cycleLabels[row.billingCycle]}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-[var(--color-foreground-muted)]">
                          Due {formatDate(row.currentPeriodEnd)}
                        </span>
                        <Badge tone={statusTone[row.display]}>
                          {statusLabel[row.display]}
                        </Badge>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        )}
      </section>
    </div>
  );
}

function Metric({
  label,
  value,
  hint,
  tone = "accent",
}: {
  label: string;
  value: number;
  hint?: string;
  tone?: "accent" | "warning" | "danger";
}) {
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2 text-sm font-medium text-[var(--color-foreground-muted)]">
            {label}
            <span
              aria-hidden
              className={
                tone === "danger"
                  ? "h-1.5 w-1.5 rounded-full bg-[var(--color-danger)]"
                  : tone === "warning"
                    ? "h-1.5 w-1.5 rounded-full bg-[var(--color-warning)]"
                    : "h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]"
              }
            />
          </span>
        }
      />
      <CardBody>
        <p className="font-display text-4xl tracking-tight">{value}</p>
        {hint ? (
          <p className="mt-1 text-xs text-[var(--color-foreground-subtle)]">
            {hint}
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}
