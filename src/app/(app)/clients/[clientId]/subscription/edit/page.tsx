import { notFound, redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { db } from "@/db";
import { clients, products, subscriptions, tiers } from "@/db/schema";

import {
  SubscriptionForm,
  type TierOption,
} from "../subscription-form";

export const metadata = { title: "Edit subscription" };

export default async function EditSubscriptionPage({
  params,
}: PageProps<"/clients/[clientId]/subscription/edit">) {
  const { clientId } = await params;

  const [client] = await db
    .select({ id: clients.id, name: clients.name })
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);
  if (!client) notFound();

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.clientId, clientId))
    .limit(1);
  if (!subscription) {
    redirect(`/clients/${clientId}/subscription/new`);
  }

  const tierRows = await db
    .select({
      id: tiers.id,
      name: tiers.name,
      productId: products.id,
      productName: products.name,
      priceMonthly: tiers.priceMonthly,
      priceQuarterly: tiers.priceQuarterly,
      priceBiannual: tiers.priceBiannual,
      priceAnnual: tiers.priceAnnual,
    })
    .from(tiers)
    .innerJoin(products, eq(products.id, tiers.productId))
    .orderBy(asc(products.name), asc(tiers.createdAt));

  const tierOptions: TierOption[] = tierRows;

  return (
    <div className="flex flex-col">
      <PageHeader
        crumbs={[
          { href: "/clients", label: "Clients" },
          { href: `/clients/${clientId}`, label: client.name },
          { label: "Edit subscription" },
        ]}
        title="Edit subscription"
      />

      <Card className="max-w-2xl">
        <CardBody className="px-8 py-8">
          <SubscriptionForm
            mode="edit"
            clientId={clientId}
            subscriptionId={subscription.id}
            defaults={{
              tierId: subscription.tierId,
              billingCycle: subscription.billingCycle,
              startDate: subscription.startDate,
            }}
            tiers={tierOptions}
          />
        </CardBody>
      </Card>
    </div>
  );
}
