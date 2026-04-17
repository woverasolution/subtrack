import "server-only";

import { Resend } from "resend";

import { env } from "./env";

export type SendEmailArgs = {
  to: string;
  subject: string;
  html: string;
  idempotencyKey?: string;
  replyTo?: string;
  tags?: Array<{ name: string; value: string }>;
};

export type SendEmailResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

let client: Resend | null = null;

function getClient(): Resend {
  if (!env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not configured.");
  }
  if (!client) {
    client = new Resend(env.RESEND_API_KEY);
  }
  return client;
}

export function fromAddress(): string {
  if (!env.RESEND_FROM_EMAIL) {
    throw new Error("RESEND_FROM_EMAIL is not configured.");
  }
  const name = env.RESEND_FROM_NAME || "SubTrack";
  return `${name} <${env.RESEND_FROM_EMAIL}>`;
}

export async function sendEmail(args: SendEmailArgs): Promise<SendEmailResult> {
  const { data, error } = await getClient().emails.send(
    {
      from: fromAddress(),
      to: [args.to],
      subject: args.subject,
      html: args.html,
      replyTo: args.replyTo,
      tags: args.tags,
    },
    args.idempotencyKey ? { idempotencyKey: args.idempotencyKey } : undefined,
  );

  if (error) {
    return { ok: false, error: error.message };
  }
  if (!data) {
    return { ok: false, error: "Resend returned no data." };
  }
  return { ok: true, id: data.id };
}
