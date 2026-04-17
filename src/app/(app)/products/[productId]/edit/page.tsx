import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { db } from "@/db";
import { products } from "@/db/schema";

import { ProductForm } from "../../product-form";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
}: PageProps<"/products/[productId]/edit">) {
  const { productId } = await params;

  const [product] = await db
    .select()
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
          { label: "Edit" },
        ]}
        title="Edit product"
      />

      <Card className="max-w-xl">
        <CardBody className="px-8 py-8">
          <ProductForm
            mode="edit"
            productId={productId}
            defaults={{ name: product.name, description: product.description }}
          />
        </CardBody>
      </Card>
    </div>
  );
}
