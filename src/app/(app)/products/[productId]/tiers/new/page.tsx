import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { db } from "@/db";
import { products } from "@/db/schema";

import { TierForm } from "../tier-form";

export const metadata = { title: "New tier" };

export default async function NewTierPage({
  params,
}: PageProps<"/products/[productId]/tiers/new">) {
  const { productId } = await params;

  const [product] = await db
    .select({ id: products.id, name: products.name })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!product) notFound();

  return (
    <div className="flex flex-col">
      <PageHeader
        crumbs={[
          { href: "/products", label: "Products" },
          { href: `/products/${productId}`, label: product.name },
          { label: "New tier" },
        ]}
        title="New tier"
        description="Set fixed ETB prices for every billing cycle this tier supports."
      />

      <Card className="max-w-2xl">
        <CardBody className="px-8 py-8">
          <TierForm mode="create" productId={productId} />
        </CardBody>
      </Card>
    </div>
  );
}
