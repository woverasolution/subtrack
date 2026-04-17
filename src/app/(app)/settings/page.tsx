import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import {
  deleteOwnerNotificationAction,
  toggleOwnerNotificationAction,
} from "@/lib/actions/owner-notifications";
import {
  getAppSettings,
  listOwnerNotifications,
} from "@/lib/settings";

import { AddOwnerNotificationForm } from "./owner-notifications-form";
import { GracePeriodForm } from "./grace-period-form";
import { TestEmailButton } from "./test-email-button";
import { TestSmsButton } from "./test-sms-button";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [settings, recipients] = await Promise.all([
    getAppSettings(),
    listOwnerNotifications(),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Settings"
        description="Control owner alerts and the grace period applied to overdue subscriptions."
      />

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl tracking-tight">
            Grace period
          </h2>
          <p className="text-sm text-[var(--color-foreground-muted)]">
            Applied before a subscription flips to pending discontinuation.
          </p>
        </div>
        <Card>
          <CardBody className="px-6 py-6">
            <GracePeriodForm defaultValue={settings.gracePeriodDays} />
          </CardBody>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl tracking-tight">Email</h2>
          <p className="text-sm text-[var(--color-foreground-muted)]">
            Verify Resend is wired up by sending a test message to your admin
            address.
          </p>
        </div>
        <Card>
          <CardBody className="px-6 py-6">
            <TestEmailButton />
          </CardBody>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl tracking-tight">SMS</h2>
          <p className="text-sm text-[var(--color-foreground-muted)]">
            Verify AfroMessage is wired up by sending a test SMS to the first
            active phone recipient in Owner notifications.
          </p>
        </div>
        <Card>
          <CardBody className="px-6 py-6">
            <TestSmsButton />
          </CardBody>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl tracking-tight">
            Owner notifications
          </h2>
          <p className="text-sm text-[var(--color-foreground-muted)]">
            Addresses and numbers that receive owner-level alerts (e.g. when a
            client&apos;s subscription enters pending discontinuation). Inactive
            rows are retained but skipped when sending.
          </p>
        </div>

        <Card>
          <CardBody className="px-6 py-6">
            <AddOwnerNotificationForm />
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-0">
            {recipients.length === 0 ? (
              <p className="px-6 py-8 text-center text-sm text-[var(--color-foreground-subtle)]">
                No owner recipients yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {recipients.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-4 px-6 py-3"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">
                          {r.value}
                        </span>
                        <Badge tone={r.type === "email" ? "accent" : "neutral"}>
                          {r.type}
                        </Badge>
                        {!r.isActive ? (
                          <Badge tone="neutral">Inactive</Badge>
                        ) : null}
                      </div>
                      {r.label ? (
                        <span className="text-xs text-[var(--color-foreground-subtle)]">
                          {r.label}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1">
                      <form action={toggleOwnerNotificationAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <input
                          type="hidden"
                          name="active"
                          value={String(r.isActive)}
                        />
                        <button
                          type="submit"
                          className="rounded-[var(--radius-md)] px-2 py-1 text-xs text-[var(--color-foreground-muted)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-accent-hover)]"
                        >
                          {r.isActive ? "Disable" : "Enable"}
                        </button>
                      </form>
                      <form action={deleteOwnerNotificationAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <ConfirmSubmit message="Remove this recipient?">
                          Remove
                        </ConfirmSubmit>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </section>
    </div>
  );
}
