import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { db } from "@/db";
import { clients, payments, subscriptions } from "@/db/schema";
import { toIsoDate } from "@/lib/billing";

import { PaymentForm } from "../../payment-form";

export const metadata = { title: "Edit payment" };

export default async function EditPaymentPage({
  params,
}: PageProps<"/clients/[clientId]/payments/[paymentId]/edit">) {
  const { clientId, paymentId } = await params;

  const [client] = await db
    .select({ id: clients.id, name: clients.name })
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);
  if (!client) notFound();

  const [row] = await db
    .select({ payment: payments, subscription: subscriptions })
    .from(payments)
    .innerJoin(subscriptions, eq(subscriptions.id, payments.subscriptionId))
    .where(eq(payments.id, paymentId))
    .limit(1);

  if (!row || row.subscription.clientId !== clientId) notFound();

  return (
    <div className="flex flex-col">
      <PageHeader
        crumbs={[
          { href: "/clients", label: "Clients" },
          { href: `/clients/${clientId}`, label: client.name },
          { label: "Edit payment" },
        ]}
        title="Edit payment"
      />

      <Card className="max-w-2xl">
        <CardBody className="px-8 py-8">
          <PaymentForm
            mode="edit"
            clientId={clientId}
            paymentId={paymentId}
            defaults={{
              amountEtb: row.payment.amountEtb,
              paidAt: toIsoDate(row.payment.paidAt),
              method: row.payment.method ?? "",
              notes: row.payment.notes ?? "",
            }}
          />
        </CardBody>
      </Card>
    </div>
  );
}
