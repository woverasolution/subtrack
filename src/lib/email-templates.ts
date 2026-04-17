import type { BillingCycle } from "@/db/schema";

import { cycleLabels, daysBetween, todayIso } from "./billing";
import { formatDate, formatEtb } from "./format";

export type ReminderKind =
  | "t_minus_5"
  | "t_minus_1"
  | "due"
  | "grace_expired"
  | "owner_alert";

export type ClientReminderContext = {
  subscriptionId: string;
  clientName: string;
  companyName: string | null;
  productName: string;
  tierName: string;
  billingCycle: BillingCycle;
  amountEtb: string;
  currentPeriodEnd: string;
  graceDays: number;
};

export type OwnerAlertContext = {
  subscriptionId: string;
  clientName: string;
  companyName: string | null;
  productName: string;
  tierName: string;
  billingCycle: BillingCycle;
  amountEtb: string;
  currentPeriodEnd: string;
  daysOverdue: number;
};

export type RenderedEmail = { subject: string; html: string };

const COMPANY_NAME = "Wovera Solutions PLC";
const COMPANY_TAGLINE = "Subscription renewal notice";
const PRODUCT_NAME = "SubTrack";
const SUPPORT_EMAIL = "billing@woverasolutions.com";

const palette = {
  page: "#f6f5ef",
  card: "#ffffff",
  border: "#e6e4d9",
  divider: "#f0eee3",
  text: "#1d1d1b",
  muted: "#5c5b4e",
  subtle: "#9a988a",
  accent: "#3a6b50",
  warning: "#b97540",
  danger: "#b24a3a",
};

type Tone = "info" | "warning" | "danger";

function toneColor(tone: Tone): string {
  switch (tone) {
    case "info":
      return palette.accent;
    case "warning":
      return palette.warning;
    case "danger":
      return palette.danger;
  }
}

function refNumber(subscriptionId: string): string {
  return subscriptionId.replace(/-/g, "").slice(0, 8).toUpperCase();
}

function wrapLayout(
  preheader: string,
  bodyInner: string,
): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${COMPANY_NAME}</title>
  </head>
  <body style="margin:0;padding:0;background:${palette.page};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${palette.text};">
    <span style="display:none !important;visibility:hidden;opacity:0;color:transparent;height:0;width:0;overflow:hidden;">${preheader}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${palette.page};padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:${palette.card};border:1px solid ${palette.border};border-radius:12px;overflow:hidden;">
            ${bodyInner}
          </table>
          <p style="margin:16px auto 0;max-width:600px;font-size:11px;line-height:1.5;color:${palette.subtle};text-align:center;">
            Sent by ${COMPANY_NAME} · ${PRODUCT_NAME}. Questions? Reply to this email or contact <a href="mailto:${SUPPORT_EMAIL}" style="color:${palette.subtle};text-decoration:underline;">${SUPPORT_EMAIL}</a>.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function headerBlock(tone: Tone, statusLabel: string): string {
  const color = toneColor(tone);
  return `
    <tr>
      <td style="padding:28px 32px 20px;border-bottom:1px solid ${palette.border};">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td style="vertical-align:top;">
              <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:${palette.subtle};">${COMPANY_NAME}</div>
              <div style="margin-top:4px;font-size:20px;font-weight:600;color:${palette.text};">${COMPANY_TAGLINE}</div>
            </td>
            <td align="right" style="vertical-align:top;">
              <span style="display:inline-block;padding:6px 12px;border-radius:999px;background:${color}1a;color:${color};font-size:12px;font-weight:600;">${statusLabel}</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  `;
}

function metaBlock(
  ctx: ClientReminderContext | OwnerAlertContext,
): string {
  const ref = refNumber(ctx.subscriptionId);
  const today = formatDate(todayIso());
  const due = formatDate(ctx.currentPeriodEnd);
  const billedTo = ctx.companyName
    ? `${ctx.clientName}<br><span style="color:${palette.muted};">${ctx.companyName}</span>`
    : ctx.clientName;

  return `
    <tr>
      <td style="padding:24px 32px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td style="vertical-align:top;width:50%;padding-right:16px;">
              <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${palette.subtle};">Billed to</div>
              <div style="margin-top:6px;font-size:14px;line-height:1.5;color:${palette.text};font-weight:500;">${billedTo}</div>
            </td>
            <td style="vertical-align:top;width:50%;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="padding:0 0 4px;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${palette.subtle};">Reference</td>
                  <td align="right" style="padding:0 0 4px;font-size:13px;color:${palette.text};font-weight:500;">#${ref}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${palette.subtle};">Issued</td>
                  <td align="right" style="padding:4px 0;font-size:13px;color:${palette.text};">${today}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0 0;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${palette.subtle};">Due</td>
                  <td align="right" style="padding:4px 0 0;font-size:13px;color:${palette.text};font-weight:600;">${due}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  `;
}

function lineItemsBlock(
  ctx: ClientReminderContext | OwnerAlertContext,
): string {
  const amount = formatEtb(ctx.amountEtb);
  return `
    <tr>
      <td style="padding:24px 32px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${palette.border};border-radius:10px;overflow:hidden;">
          <tr style="background:${palette.page};">
            <td style="padding:10px 16px;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${palette.muted};">Description</td>
            <td align="right" style="padding:10px 16px;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${palette.muted};">Amount</td>
          </tr>
          <tr>
            <td style="padding:16px;vertical-align:top;border-top:1px solid ${palette.border};">
              <div style="font-size:15px;font-weight:600;color:${palette.text};">${ctx.productName}</div>
              <div style="margin-top:4px;font-size:13px;color:${palette.muted};">${ctx.tierName} · ${cycleLabels[ctx.billingCycle]} cycle</div>
            </td>
            <td align="right" style="padding:16px;vertical-align:top;border-top:1px solid ${palette.border};font-size:15px;color:${palette.text};font-weight:500;">${amount}</td>
          </tr>
          <tr style="background:${palette.page};">
            <td style="padding:14px 16px;border-top:1px solid ${palette.border};font-size:13px;letter-spacing:0.04em;text-transform:uppercase;color:${palette.muted};">Total due</td>
            <td align="right" style="padding:14px 16px;border-top:1px solid ${palette.border};font-size:16px;color:${palette.text};font-weight:700;">${amount}</td>
          </tr>
        </table>
      </td>
    </tr>
  `;
}

function messageBlock(tone: Tone, greeting: string, body: string): string {
  const color = toneColor(tone);
  return `
    <tr>
      <td style="padding:24px 32px 4px;">
        <p style="margin:0 0 10px;font-size:15px;color:${palette.text};">${greeting}</p>
        <p style="margin:0;font-size:14px;line-height:1.6;color:${palette.muted};">${body}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 32px 0;">
        <div style="height:3px;background:${color};border-radius:3px;"></div>
      </td>
    </tr>
  `;
}

function footerBlock(note: string): string {
  return `
    <tr>
      <td style="padding:20px 32px 28px;">
        <p style="margin:0;font-size:12px;line-height:1.55;color:${palette.subtle};">${note}</p>
      </td>
    </tr>
  `;
}

type StageCopy = {
  statusLabel: string;
  tone: Tone;
  subject: (ctx: ClientReminderContext) => string;
  body: (ctx: ClientReminderContext) => string;
  preheader: (ctx: ClientReminderContext) => string;
};

const stages: Record<
  Exclude<ReminderKind, "owner_alert">,
  StageCopy
> = {
  t_minus_5: {
    statusLabel: "Due in 5 days",
    tone: "info",
    subject: (ctx) =>
      `${ctx.productName} renewal — due ${formatDate(ctx.currentPeriodEnd)}`,
    preheader: (ctx) =>
      `Your ${ctx.productName} ${ctx.tierName} renewal is due on ${formatDate(ctx.currentPeriodEnd)}.`,
    body: (ctx) =>
      `A friendly heads-up that your <strong>${ctx.productName} · ${ctx.tierName}</strong> subscription renews in 5 days. You don't need to do anything yet — this notice is just so the date is on your radar. Once you've sent payment, reply to this email and we'll log it on our side.`,
  },
  t_minus_1: {
    statusLabel: "Due tomorrow",
    tone: "warning",
    subject: (ctx) =>
      `Renewal tomorrow — ${ctx.productName} ${ctx.tierName}`,
    preheader: (ctx) =>
      `Your ${ctx.productName} subscription renews tomorrow, ${formatDate(ctx.currentPeriodEnd)}.`,
    body: (ctx) =>
      `Your <strong>${ctx.productName} · ${ctx.tierName}</strong> subscription renews tomorrow. If payment is already on the way, no action is needed — otherwise, please arrange it at your earliest convenience to keep the service uninterrupted.`,
  },
  due: {
    statusLabel: "Due today",
    tone: "warning",
    subject: (ctx) =>
      `Due today — ${ctx.productName} ${ctx.tierName} renewal`,
    preheader: (ctx) =>
      `Your ${ctx.productName} renewal is due today (${formatDate(ctx.currentPeriodEnd)}).`,
    body: (ctx) =>
      `Your <strong>${ctx.productName} · ${ctx.tierName}</strong> subscription is due today. You have a ${ctx.graceDays}-day grace window to complete payment before the account is flagged for review. Once paid, reply to this email and we'll reconcile on our side.`,
  },
  grace_expired: {
    statusLabel: "Past grace period",
    tone: "danger",
    subject: (ctx) =>
      `Action needed — ${ctx.productName} renewal past grace period`,
    preheader: (ctx) =>
      `Your ${ctx.productName} renewal is past the ${ctx.graceDays}-day grace period.`,
    body: (ctx) => {
      const overdue = Math.max(
        0,
        -daysBetween(todayIso(), ctx.currentPeriodEnd),
      );
      return `Your <strong>${ctx.productName} · ${ctx.tierName}</strong> subscription was due on ${formatDate(ctx.currentPeriodEnd)} and is now ${overdue} days past the ${ctx.graceDays}-day grace period. To keep the service active, please arrange payment as soon as possible. If payment has already been sent, reply to this email with proof and we'll reconcile on our side.`;
    },
  },
};

export function renderClientReminder(
  kind: Exclude<ReminderKind, "owner_alert">,
  ctx: ClientReminderContext,
): RenderedEmail {
  const stage = stages[kind];
  const greeting = `Hi ${ctx.clientName},`;
  const body = stage.body(ctx);

  const inner =
    headerBlock(stage.tone, stage.statusLabel) +
    metaBlock(ctx) +
    lineItemsBlock(ctx) +
    messageBlock(stage.tone, greeting, body) +
    footerBlock(
      `This is an automated renewal notice from ${COMPANY_NAME}. Payment details and terms are the same as on previous cycles — contact ${SUPPORT_EMAIL} if anything has changed.`,
    );

  return {
    subject: stage.subject(ctx),
    html: wrapLayout(stage.preheader(ctx), inner),
  };
}

export function renderOwnerAlert(ctx: OwnerAlertContext): RenderedEmail {
  const who = ctx.companyName
    ? `${ctx.clientName} (${ctx.companyName})`
    : ctx.clientName;

  const inner =
    headerBlock("danger", `Owner alert · ${ctx.daysOverdue}d overdue`) +
    metaBlock(ctx) +
    lineItemsBlock(ctx) +
    messageBlock(
      "danger",
      "Heads up —",
      `<strong>${who}</strong> is ${ctx.daysOverdue} days past their ${formatDate(ctx.currentPeriodEnd)} renewal and the grace period has expired. The subscription is flagged for discontinuation. Open SubTrack to review and decide whether to discontinue or reach out directly.`,
    ) +
    footerBlock(
      `This is an internal alert to the owner notification list. Manage recipients at /settings.`,
    );

  return {
    subject: `Owner alert — ${who} is ${ctx.daysOverdue} days overdue`,
    html: wrapLayout(
      `${who} is ${ctx.daysOverdue} days past their renewal.`,
      inner,
    ),
  };
}
