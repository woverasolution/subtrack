import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { db } from "@/db";
import { clientContacts, clients } from "@/db/schema";

export const metadata = { title: "Clients" };

export default async function ClientsPage() {
  const rows = await db
    .select({
      id: clients.id,
      name: clients.name,
      companyName: clients.companyName,
      contactCount: sql<number>`cast(count(${clientContacts.id}) as int)`.as(
        "contact_count",
      ),
    })
    .from(clients)
    .leftJoin(clientContacts, eq(clientContacts.clientId, clients.id))
    .groupBy(clients.id)
    .orderBy(desc(clients.createdAt));

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Clients"
        description="Every client has one subscription in v1. Add emails and phone numbers so SubTrack can reach them when renewals come due."
        action={<LinkButton href="/clients/new">New client</LinkButton>}
      />

      {rows.length === 0 ? (
        <Card>
          <CardBody className="flex flex-col items-start gap-3 px-8 py-12">
            <h3 className="font-display text-xl tracking-tight">
              No clients yet
            </h3>
            <p className="max-w-md text-sm leading-relaxed text-[var(--color-foreground-muted)]">
              Add your first client to start managing their subscription.
            </p>
            <LinkButton href="/clients/new" className="mt-2">
              New client
            </LinkButton>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-3">
          {rows.map((client) => (
            <Link key={client.id} href={`/clients/${client.id}`}>
              <Card className="transition-shadow hover:shadow-[var(--shadow-card-hover)]">
                <CardBody className="flex items-center justify-between gap-6 px-6 py-5">
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display text-lg tracking-tight">
                      {client.name}
                    </h3>
                    {client.companyName ? (
                      <p className="text-sm text-[var(--color-foreground-muted)]">
                        {client.companyName}
                      </p>
                    ) : null}
                  </div>
                  <Badge tone="neutral">
                    {client.contactCount}{" "}
                    {client.contactCount === 1 ? "contact" : "contacts"}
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
