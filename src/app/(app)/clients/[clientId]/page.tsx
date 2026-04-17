import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { db } from "@/db";
import {
  clientContacts,
  clients,
  payments,
  products,
  subscriptions,
  tiers,
} from "@/db/schema";
import { deleteClientAction } from "@/lib/actions/clients";
import {
  deleteContactAction,
  setPrimaryContactAction,
} from "@/lib/actions/contacts";
import { deletePaymentAction } from "@/lib/actions/payments";
import {
  discontinueSubscriptionAction,
  reactivateSubscriptionAction,
} from "@/lib/actions/subscriptions";
import { cycleLabels, priceForCycle } from "@/lib/billing";
import { formatDate, formatEtb } from "@/lib/format";
import { getGracePeriodDays } from "@/lib/settings";
import {
  deriveStatus,
  statusLabel,
  statusTone,
} from "@/lib/subscription-status";

import { AddContactForm } from "./add-contact-form";

export async function generateMetadata({
  params,
}: PageProps<"/clients/[clientId]">) {
  const { clientId } = await params;
  const [client] = await db
    .select({ name: clients.name })
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);
  return { title: client?.name ?? "Client" };
}

export default async function ClientDetailPage({
  params,
}: PageProps<"/clients/[clientId]">) {
  const { clientId } = await params;

  const [client] = await db
    .select()
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);

  if (!client) notFound();

  const [subscriptionRow] = await db
    .select({
      subscription: subscriptions,
      tier: tiers,
      product: products,
    })
    .from(subscriptions)
    .innerJoin(tiers, eq(tiers.id, subscriptions.tierId))
    .innerJoin(products, eq(products.id, tiers.productId))
    .where(eq(subscriptions.clientId, clientId))
    .limit(1);

  const contacts = await db
    .select()
    .from(clientContacts)
    .where(eq(clientContacts.clientId, clientId))
    .orderBy(asc(clientContacts.type), asc(clientContacts.createdAt));

  const paymentRows = subscriptionRow
    ? await db
        .select()
        .from(payments)
        .where(eq(payments.subscriptionId, subscriptionRow.subscription.id))
        .orderBy(desc(payments.paidAt))
        .limit(10)
    : [];

  const emails = contacts.filter((c) => c.type === "email");
  const phones = contacts.filter((c) => c.type === "phone");

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        crumbs={[
          { href: "/clients", label: "Clients" },
          { label: client.name },
        ]}
        title={client.name}
        description={client.companyName ?? undefined}
        action={
          <>
            <LinkButton
              variant="secondary"
              href={`/clients/${clientId}/edit`}
            >
              Edit
            </LinkButton>
            <form action={deleteClientAction}>
              <input type="hidden" name="clientId" value={clientId} />
              <ConfirmSubmit message="Delete this client? Their subscription and payments will also be removed.">
                Delete
              </ConfirmSubmit>
            </form>
          </>
        }
      />

      <SubscriptionSection
        clientId={clientId}
        data={subscriptionRow}
        graceDays={await getGracePeriodDays()}
      />

      {subscriptionRow ? (
        <PaymentsSection
          clientId={clientId}
          subscriptionId={subscriptionRow.subscription.id}
          items={paymentRows}
        />
      ) : null}

      {client.notes ? (
        <Card>
          <CardHeader title="Internal notes" />
          <CardBody>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--color-foreground-muted)]">
              {client.notes}
            </p>
          </CardBody>
        </Card>
      ) : null}

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl tracking-tight">Contacts</h2>
          <p className="text-sm text-[var(--color-foreground-muted)]">
            Add every address and number SubTrack should reach. Mark one email
            and one phone as primary — reminders always go to every contact.
          </p>
        </div>

        <Card>
          <CardBody className="px-6 py-5">
            <AddContactForm clientId={clientId} />
          </CardBody>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <ContactList
            clientId={clientId}
            title="Emails"
            items={emails}
            emptyLabel="No email contacts yet."
          />
          <ContactList
            clientId={clientId}
            title="Phones"
            items={phones}
            emptyLabel="No phone contacts yet."
          />
        </div>
      </section>
    </div>
  );
}

type SubscriptionRow = {
  subscription: typeof subscriptions.$inferSelect;
  tier: typeof tiers.$inferSelect;
  product: typeof products.$inferSelect;
};

function SubscriptionSection({
  clientId,
  data,
  graceDays,
}: {
  clientId: string;
  data: SubscriptionRow | undefined;
  graceDays: number;
}) {
  if (!data) {
    return (
      <Card>
        <CardBody className="flex flex-col items-start gap-3 px-6 py-8">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-lg tracking-tight">
              No subscription assigned
            </h2>
            <p className="text-sm text-[var(--color-foreground-muted)]">
              Pick a product tier and billing cycle to start tracking renewals.
            </p>
          </div>
          <LinkButton
            href={`/clients/${clientId}/subscription/new`}
            className="mt-2"
          >
            Assign subscription
          </LinkButton>
        </CardBody>
      </Card>
    );
  }

  const { subscription, tier, product } = data;
  const display = deriveStatus(subscription, graceDays);
  const price = priceForCycle(tier, subscription.billingCycle);
  const isDiscontinued = subscription.status === "discontinued";

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            Subscription
            <Badge tone={statusTone[display]}>{statusLabel[display]}</Badge>
          </span>
        }
        action={
          <>
            {isDiscontinued ? (
              <form action={reactivateSubscriptionAction}>
                <input type="hidden" name="clientId" value={clientId} />
                <input
                  type="hidden"
                  name="subscriptionId"
                  value={subscription.id}
                />
                <button
                  type="submit"
                  className="inline-flex h-9 items-center rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-foreground-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-foreground)]"
                >
                  Reactivate
                </button>
              </form>
            ) : (
              <>
                <LinkButton
                  size="sm"
                  href={`/clients/${clientId}/payments/new`}
                >
                  Record payment
                </LinkButton>
                <LinkButton
                  size="sm"
                  variant="secondary"
                  href={`/clients/${clientId}/subscription/edit`}
                >
                  Edit
                </LinkButton>
                <form action={discontinueSubscriptionAction}>
                  <input type="hidden" name="clientId" value={clientId} />
                  <input
                    type="hidden"
                    name="subscriptionId"
                    value={subscription.id}
                  />
                  <ConfirmSubmit message="Mark this subscription as discontinued? Reminders will stop.">
                    Discontinue
                  </ConfirmSubmit>
                </form>
              </>
            )}
          </>
        }
      />
      <CardBody className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <InfoCell label="Product">{product.name}</InfoCell>
        <InfoCell label="Tier">{tier.name}</InfoCell>
        <InfoCell label="Cycle">
          {cycleLabels[subscription.billingCycle]}
        </InfoCell>
        <InfoCell label="Price">{formatEtb(price)}</InfoCell>
        <InfoCell label="Started">{formatDate(subscription.startDate)}</InfoCell>
        <InfoCell label="Next due">
          {formatDate(subscription.currentPeriodEnd)}
        </InfoCell>
        {subscription.discontinuedAt ? (
          <InfoCell label="Discontinued">
            {formatDate(subscription.discontinuedAt)}
          </InfoCell>
        ) : null}
      </CardBody>
    </Card>
  );
}

function InfoCell({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] uppercase tracking-wide text-[var(--color-foreground-subtle)]">
        {label}
      </span>
      <span className="font-medium text-[var(--color-foreground)]">
        {children}
      </span>
    </div>
  );
}

function PaymentsSection({
  clientId,
  subscriptionId,
  items,
}: {
  clientId: string;
  subscriptionId: string;
  items: Array<{
    id: string;
    amountEtb: string;
    paidAt: Date;
    periodStart: string;
    periodEnd: string;
    method: string | null;
  }>;
}) {
  return (
    <Card>
      <CardHeader
        title="Payments"
        action={
          <LinkButton
            size="sm"
            variant="secondary"
            href={`/clients/${clientId}/payments/new`}
          >
            Record payment
          </LinkButton>
        }
      />
      <CardBody className="p-0">
        {items.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-[var(--color-foreground-subtle)]">
            No payments recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {items.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-4 px-6 py-3"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm font-medium">
                    {formatEtb(p.amountEtb)}
                    {p.method ? (
                      <span className="text-[var(--color-foreground-subtle)]">
                        {" "}· {p.method}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-xs text-[var(--color-foreground-muted)]">
                    Paid {formatDate(p.paidAt)} · Covers{" "}
                    {formatDate(p.periodStart)} → {formatDate(p.periodEnd)}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href={`/clients/${clientId}/payments/${p.id}/edit`}
                    className="rounded-[var(--radius-md)] px-2 py-1 text-xs text-[var(--color-foreground-muted)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-accent-hover)]"
                  >
                    Edit
                  </Link>
                  <form action={deletePaymentAction}>
                    <input type="hidden" name="clientId" value={clientId} />
                    <input
                      type="hidden"
                      name="subscriptionId"
                      value={subscriptionId}
                    />
                    <input type="hidden" name="paymentId" value={p.id} />
                    <ConfirmSubmit message="Delete this payment? The subscription's next due date will not be rolled back automatically.">
                      Delete
                    </ConfirmSubmit>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

function ContactList({
  clientId,
  title,
  items,
  emptyLabel,
}: {
  clientId: string;
  title: string;
  items: Array<{
    id: string;
    value: string;
    label: string | null;
    isPrimary: boolean;
  }>;
  emptyLabel: string;
}) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardBody className="flex flex-col gap-2 px-4 py-4">
        {items.length === 0 ? (
          <p className="px-2 py-2 text-sm text-[var(--color-foreground-subtle)]">
            {emptyLabel}
          </p>
        ) : (
          items.map((contact) => (
            <div
              key={contact.id}
              className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] px-3 py-2 transition-colors hover:bg-[var(--color-surface-muted)]"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-[var(--color-foreground)]">
                    {contact.value}
                  </span>
                  {contact.isPrimary ? (
                    <Badge tone="accent">Primary</Badge>
                  ) : null}
                </div>
                {contact.label ? (
                  <span className="text-xs text-[var(--color-foreground-subtle)]">
                    {contact.label}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-1">
                {!contact.isPrimary ? (
                  <form action={setPrimaryContactAction}>
                    <input type="hidden" name="clientId" value={clientId} />
                    <input type="hidden" name="contactId" value={contact.id} />
                    <button
                      type="submit"
                      className="rounded-[var(--radius-md)] px-2 py-1 text-xs text-[var(--color-foreground-muted)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-accent-hover)]"
                    >
                      Make primary
                    </button>
                  </form>
                ) : null}
                <form action={deleteContactAction}>
                  <input type="hidden" name="clientId" value={clientId} />
                  <input type="hidden" name="contactId" value={contact.id} />
                  <button
                    type="submit"
                    aria-label="Delete contact"
                    className="rounded-[var(--radius-md)] px-2 py-1 text-xs text-[var(--color-foreground-muted)] transition-colors hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                  >
                    Remove
                  </button>
                </form>
              </div>
            </div>
          ))
        )}
      </CardBody>
    </Card>
  );
}
