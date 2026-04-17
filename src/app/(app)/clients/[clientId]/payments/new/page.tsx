import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { db } from "@/db";
import { clients, payments, subscriptions, tiers } from "@/db/schema";
import {
  computePeriodEnd,
  priceForCycle,
  todayIso,
} from "@/lib/billing";

import { PaymentForm } from "../payment-form";

export const metadata = { title: "Record payment" };

export default async function NewPaymentPage({
  params,
}: PageProps<"/clients/[clientId]/payments/new">) {
  const { clientId } = await params;

  const [client] = await db
    .select({ id: clients.id, name: clients.name })
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);
  if (!client) notFound();

  const [row] = await db
    .select({ subscription: subscriptions, tier: tiers })
    .from(subscriptions)
    .innerJoin(tiers, eq(tiers.id, subscriptions.tierId))
    .where(eq(subscriptions.clientId, clientId))
    .limit(1);

  if (!row) notFound();

  const [lastPayment] = await db
    .select({ periodEnd: payments.periodEnd })
    .from(payments)
    .where(eq(payments.subscriptionId, row.subscription.id))
    .orderBy(desc(payments.periodEnd))
    .limit(1);

  const periodStart =
    lastPayment?.periodEnd ?? row.subscription.startDate;
  const periodEnd = computePeriodEnd(
    periodStart,
    row.subscription.billingCycle,
  );

  return (
    <div className="flex flex-col">
      <PageHeader
        crumbs={[
          { href: "/clients", label: "Clients" },
          { href: `/clients/${clientId}`, label: client.name },
          { label: "Record payment" },
        ]}
        title="Record payment"
        description="Logs the payment and advances the subscription's next due date to the period end."
      />

      <Card className="max-w-2xl">
        <CardBody className="px-8 py-8">
          <PaymentForm
            mode="create"
            clientId={clientId}
            subscriptionId={row.subscription.id}
            defaults={{
              amountEtb: priceForCycle(row.tier, row.subscription.billingCycle),
              paidAt: todayIso(),
              periodStart,
              periodEnd,
              method: "",
              notes: "",
            }}
          />
        </CardBody>
      </Card>
    </div>
  );
}
