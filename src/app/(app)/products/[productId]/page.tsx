import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { db } from "@/db";
import { products, tiers } from "@/db/schema";
import { deleteProductAction } from "@/lib/actions/products";
import { deleteTierAction } from "@/lib/actions/tiers";
import { formatEtb } from "@/lib/format";

export async function generateMetadata({
  params,
}: PageProps<"/products/[productId]">) {
  const { productId } = await params;
  const [product] = await db
    .select({ name: products.name })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  return { title: product?.name ?? "Product" };
}

export default async function ProductDetailPage({
  params,
}: PageProps<"/products/[productId]">) {
  const { productId } = await params;

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!product) notFound();

  const productTiers = await db
    .select()
    .from(tiers)
    .where(eq(tiers.productId, productId))
    .orderBy(asc(tiers.createdAt));

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        crumbs={[
          { href: "/products", label: "Products" },
          { label: product.name },
        ]}
        title={product.name}
        description={product.description ?? undefined}
        action={
          <>
            <LinkButton
              variant="secondary"
              href={`/products/${productId}/edit`}
            >
              Edit product
            </LinkButton>
            <form action={deleteProductAction}>
              <input type="hidden" name="productId" value={productId} />
              <ConfirmSubmit message="Delete this product and all its tiers? This cannot be undone.">
                Delete
              </ConfirmSubmit>
            </form>
          </>
        }
      />

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-xl tracking-tight">Tiers</h2>
            <p className="text-sm text-[var(--color-foreground-muted)]">
              Fixed ETB prices per billing cycle. Clients lock into a tier when
              they subscribe.
            </p>
          </div>
          <LinkButton
            size="sm"
            href={`/products/${productId}/tiers/new`}
          >
            New tier
          </LinkButton>
        </div>

        {productTiers.length === 0 ? (
          <Card>
            <CardBody className="px-6 py-10 text-center">
              <p className="text-sm text-[var(--color-foreground-muted)]">
                No tiers yet. Add one to start subscribing clients.
              </p>
            </CardBody>
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {productTiers.map((tier) => (
              <Card key={tier.id}>
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      {tier.name}
                      <Badge tone="accent">ETB</Badge>
                    </span>
                  }
                  action={
                    <>
                      <LinkButton
                        size="sm"
                        variant="secondary"
                        href={`/products/${productId}/tiers/${tier.id}/edit`}
                      >
                        Edit
                      </LinkButton>
                      <form action={deleteTierAction}>
                        <input
                          type="hidden"
                          name="productId"
                          value={productId}
                        />
                        <input
                          type="hidden"
                          name="tierId"
                          value={tier.id}
                        />
                        <ConfirmSubmit message={`Delete the "${tier.name}" tier?`}>
                          Delete
                        </ConfirmSubmit>
                      </form>
                    </>
                  }
                />
                <CardBody className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                  <PriceCell label="Monthly" value={tier.priceMonthly} />
                  <PriceCell label="Quarterly" value={tier.priceQuarterly} />
                  <PriceCell label="Biannual" value={tier.priceBiannual} />
                  <PriceCell label="Annual" value={tier.priceAnnual} />
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function PriceCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] uppercase tracking-wide text-[var(--color-foreground-subtle)]">
        {label}
      </span>
      <span className="font-display text-lg tracking-tight">
        {formatEtb(value)}
      </span>
    </div>
  );
}
