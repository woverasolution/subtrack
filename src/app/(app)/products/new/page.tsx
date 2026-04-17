import { PageHeader } from "@/components/page-header";
import { Card, CardBody } from "@/components/ui/card";

import { ProductForm } from "../product-form";

export const metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <div className="flex flex-col">
      <PageHeader
        crumbs={[{ href: "/products", label: "Products" }, { label: "New" }]}
        title="New product"
        description="Give the product a name. You can add tiers with pricing immediately after."
      />

      <Card className="max-w-xl">
        <CardBody className="px-8 py-8">
          <ProductForm mode="create" />
        </CardBody>
      </Card>
    </div>
  );
}
