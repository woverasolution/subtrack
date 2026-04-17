import Link from "next/link";
import { desc, eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { db } from "@/db";
import {
  clients,
  payments,
  products,
  subscriptions,
  tiers,
} from "@/db/schema";
import { formatDate, formatEtb } from "@/lib/format";

export const metadata = { title: "Payments" };

export default async function PaymentsPage() {
  const rows = await db
    .select({
      id: payments.id,
      amountEtb: payments.amountEtb,
      paidAt: payments.paidAt,
      periodStart: payments.periodStart,
      periodEnd: payments.periodEnd,
      method: payments.method,
      clientId: clients.id,
      clientName: clients.name,
      companyName: clients.companyName,
      productName: products.name,
      tierName: tiers.name,
    })
    .from(payments)
    .innerJoin(subscriptions, eq(subscriptions.id, payments.subscriptionId))
    .innerJoin(clients, eq(clients.id, subscriptions.clientId))
    .innerJoin(tiers, eq(tiers.id, subscriptions.tierId))
    .innerJoin(products, eq(products.id, tiers.productId))
    .orderBy(desc(payments.paidAt))
    .limit(200);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Payments"
        description="Most recent first. Record new payments from a client's page."
      />

      {rows.length === 0 ? (
        <Card>
          <CardBody className="px-6 py-10 text-center">
            <p className="text-sm text-[var(--color-foreground-muted)]">
              No payments recorded yet.
            </p>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody className="p-0">
            <ul className="divide-y divide-[var(--color-border)]">
              {rows.map((row) => (
                <li key={row.id}>
                  <Link
                    href={`/clients/${row.clientId}/payments/${row.id}/edit`}
                    className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[var(--color-surface-muted)]"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-medium text-[var(--color-foreground)]">
                        {row.clientName}
                        {row.companyName ? (
                          <span className="text-[var(--color-foreground-subtle)]">
                            {" "}· {row.companyName}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-xs text-[var(--color-foreground-muted)]">
                        {row.productName} · {row.tierName}
                        {row.method ? ` · ${row.method}` : ""}
                      </span>
                      <span className="text-[11px] text-[var(--color-foreground-subtle)]">
                        Covers {formatDate(row.periodStart)} →{" "}
                        {formatDate(row.periodEnd)}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="font-medium">
                        {formatEtb(row.amountEtb)}
                      </span>
                      <span className="text-xs text-[var(--color-foreground-subtle)]">
                        {formatDate(row.paidAt)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
