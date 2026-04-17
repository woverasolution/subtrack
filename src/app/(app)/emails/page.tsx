import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import type { ReminderKind } from "@/db/schema";
import { formatDate } from "@/lib/format";
import { listReminderLogs } from "@/lib/reminder-logs";

export const metadata = { title: "Emails" };

const kindLabels: Record<ReminderKind, string> = {
  t_minus_5: "5 days out",
  t_minus_1: "Due tomorrow",
  due: "Due today",
  grace_expired: "Grace expired",
  owner_alert: "Owner alert",
};

function formatSentAt(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function EmailsPage() {
  const rows = await listReminderLogs("email");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Emails"
        description="All reminder emails sent through Resend."
      />

      {rows.length === 0 ? (
        <Card>
          <CardBody className="px-6 py-10 text-center">
            <p className="text-sm text-[var(--color-foreground-muted)]">
              No emails sent yet.
            </p>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody className="p-0">
            <ul className="divide-y divide-[var(--color-border)]">
              {rows.map((row) => (
                <li
                  key={row.id}
                  className="flex items-start justify-between gap-4 px-6 py-4"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">
                        {row.companyName}
                      </span>
                      <Badge tone="accent">{kindLabels[row.kind]}</Badge>
                      {row.status === "failed" ? (
                        <Badge tone="danger">Failed</Badge>
                      ) : (
                        <Badge tone="success">Sent</Badge>
                      )}
                    </div>
                    <span className="text-xs text-[var(--color-foreground-muted)]">
                      {row.productName} · {row.tierName} · to{" "}
                      {row.contactName ?? "contact"} ({row.recipient})
                    </span>
                    <span className="text-[11px] text-[var(--color-foreground-subtle)]">
                      Period ending {formatDate(row.periodEnd)}
                      {row.providerMessageId ? (
                        <> · id {row.providerMessageId}</>
                      ) : null}
                    </span>
                    {row.error ? (
                      <span className="text-[11px] text-[var(--color-danger)]">
                        {row.error}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-xs text-[var(--color-foreground-subtle)]">
                    {formatSentAt(row.sentAt)}
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
