import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { db } from "@/db";
import { clients } from "@/db/schema";

import { ClientForm } from "../../client-form";

export const metadata = { title: "Edit client" };

export default async function EditClientPage({
  params,
}: PageProps<"/clients/[clientId]/edit">) {
  const { clientId } = await params;

  const [client] = await db
    .select()
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);

  if (!client) notFound();

  return (
    <div className="flex flex-col">
      <PageHeader
        crumbs={[
          { href: "/clients", label: "Clients" },
          { href: `/clients/${clientId}`, label: client.name },
          { label: "Edit" },
        ]}
        title="Edit client"
      />

      <Card className="max-w-2xl">
        <CardBody className="px-8 py-8">
          <ClientForm
            mode="edit"
            clientId={clientId}
            defaults={{
              name: client.name,
              companyName: client.companyName,
              notes: client.notes,
            }}
          />
        </CardBody>
      </Card>
    </div>
  );
}
