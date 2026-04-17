import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { db } from "@/db";
import { products, tiers } from "@/db/schema";

export const metadata = { title: "Products" };

export default async function ProductsPage() {
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      description: products.description,
      tierCount: sql<number>`cast(count(${tiers.id}) as int)`.as("tier_count"),
    })
    .from(products)
    .leftJoin(tiers, eq(tiers.productId, products.id))
    .groupBy(products.id)
    .orderBy(desc(products.createdAt));

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Products"
        description="SaaS products you offer. Each product holds one or more tiers with fixed ETB prices per billing cycle."
        action={<LinkButton href="/products/new">New product</LinkButton>}
      />

      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-3">
          {rows.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.id}`}
              className="group"
            >
              <Card className="transition-shadow hover:shadow-[var(--shadow-card-hover)]">
                <CardBody className="flex items-center justify-between gap-6 px-6 py-5">
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display text-lg tracking-tight">
                      {product.name}
                    </h3>
                    {product.description ? (
                      <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-foreground-muted)]">
                        {product.description}
                      </p>
                    ) : null}
                  </div>
                  <Badge tone="neutral">
                    {product.tierCount}{" "}
                    {product.tierCount === 1 ? "tier" : "tiers"}
                  </Badge>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <Card>
      <CardBody className="flex flex-col items-start gap-3 px-8 py-12">
        <h3 className="font-display text-xl tracking-tight">
          No products yet
        </h3>
        <p className="max-w-md text-sm leading-relaxed text-[var(--color-foreground-muted)]">
          Create your first product to start assigning tiers and subscribing
          clients.
        </p>
        <LinkButton href="/products/new" className="mt-2">
          New product
        </LinkButton>
      </CardBody>
    </Card>
  );
}
