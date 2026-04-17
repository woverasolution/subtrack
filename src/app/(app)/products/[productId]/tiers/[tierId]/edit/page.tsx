import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { db } from "@/db";
import { products, tiers } from "@/db/schema";

import { TierForm } from "../../tier-form";

export const metadata = { title: "Edit tier" };

export default async function EditTierPage({
  params,
}: PageProps<"/products/[productId]/tiers/[tierId]/edit">) {
  const { productId, tierId } = await params;

  const [product] = await db
    .select({ id: products.id, name: products.name })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!product) notFound();

  const [tier] = await db
    .select()
    .from(tiers)
    .where(and(eq(tiers.id, tierId), eq(tiers.productId, productId)))
    .limit(1);

  if (!tier) notFound();

  return (
    <div className="flex flex-col">
      <PageHeader
        crumbs={[
          { href: "/products", label: "Products" },
          { href: `/products/${productId}`, label: product.name },
          { label: `Edit ${tier.name}` },
        ]}
        title={`Edit ${tier.name}`}
      />

      <Card className="max-w-2xl">
        <CardBody className="px-8 py-8">
          <TierForm
            mode="edit"
            productId={productId}
            tierId={tierId}
            defaults={{
              name: tier.name,
              priceMonthly: tier.priceMonthly,
              priceQuarterly: tier.priceQuarterly,
              priceBiannual: tier.priceBiannual,
              priceAnnual: tier.priceAnnual,
            }}
          />
        </CardBody>
      </Card>
    </div>
  );
}
