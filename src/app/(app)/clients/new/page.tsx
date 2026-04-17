import { PageHeader } from "@/components/page-header";
import { Card, CardBody } from "@/components/ui/card";

import { ClientForm } from "../client-form";

export const metadata = { title: "New client" };

export default function NewClientPage() {
  return (
    <div className="flex flex-col">
      <PageHeader
        crumbs={[{ href: "/clients", label: "Clients" }, { label: "New" }]}
        title="New client"
        description="Start with the core details. You can add emails, phone numbers, and a subscription from the detail page."
      />

      <Card className="max-w-2xl">
        <CardBody className="px-8 py-8">
          <ClientForm mode="create" />
        </CardBody>
      </Card>
    </div>
  );
}
