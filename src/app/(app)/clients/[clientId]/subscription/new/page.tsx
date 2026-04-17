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

export const metadata = { title: "Assign subscription" };

export default async function NewSubscriptionPage({
  params,
}: PageProps<"/clients/[clientId]/subscription/new">) {
  const { clientId } = await params;

  const [client] = await db
    .select({ id: clients.id, name: clients.name })
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);
  if (!client) notFound();

  const [existing] = await db
    .select({ id: subscriptions.id })
    .from(subscriptions)
    .where(eq(subscriptions.clientId, clientId))
    .limit(1);
  if (existing) {
    redirect(`/clients/${clientId}/subscription/edit`);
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
          { label: "Assign subscription" },
        ]}
        title="Assign subscription"
        description="Pick a tier and billing cycle. SubTrack computes the next due date from the start you choose."
      />

      <Card className="max-w-2xl">
        <CardBody className="px-8 py-8">
          <SubscriptionForm
            mode="assign"
            clientId={clientId}
            tiers={tierOptions}
          />
        </CardBody>
      </Card>
    </div>
  );
}
