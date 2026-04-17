import "server-only";

import { env } from "./env";

export type SendSmsArgs = {
  to: string;
  message: string;
  callback?: string;
};

export type SendSmsResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

type AfroResponseBody = {
  acknowledge?: string;
  response?:
    | string
    | {
        message_id?: string;
        status?: string;
        errors?: unknown;
        message?: string;
      };
};

function assertConfigured(): void {
  if (!env.AFROMESSAGE_API_TOKEN) {
    throw new Error("AFROMESSAGE_API_TOKEN is not configured.");
  }
}

function describeFailure(
  status: number,
  raw: AfroResponseBody | null,
  fallback: string,
): string {
  if (raw?.response && typeof raw.response === "object") {
    const r = raw.response;
    if (typeof r.message === "string" && r.message) return r.message;
    if (r.errors) return JSON.stringify(r.errors);
    if (typeof r.status === "string" && r.status) return r.status;
  }
  if (typeof raw?.response === "string" && raw.response) return raw.response;
  if (fallback) return fallback;
  return `AfroMessage request failed (HTTP ${status}).`;
}

export async function sendSms(args: SendSmsArgs): Promise<SendSmsResult> {
  assertConfigured();

  const body: Record<string, string> = {
    to: args.to,
    message: args.message,
  };
  if (env.AFROMESSAGE_IDENTIFIER_ID) {
    body.from = env.AFROMESSAGE_IDENTIFIER_ID;
  }
  if (env.AFROMESSAGE_SENDER_NAME) {
    body.sender = env.AFROMESSAGE_SENDER_NAME;
  }
  if (args.callback) {
    body.callback = args.callback;
  }

  let res: Response;
  try {
    res = await fetch("https://api.afromessage.com/api/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.AFROMESSAGE_API_TOKEN}`,
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  const rawText = await res.text();

  let parsed: AfroResponseBody | null = null;
  try {
    parsed = JSON.parse(rawText) as AfroResponseBody;
  } catch {
    parsed = null;
  }

  if (
    parsed?.acknowledge === "success" &&
    parsed.response &&
    typeof parsed.response === "object" &&
    parsed.response.message_id
  ) {
    return { ok: true, id: parsed.response.message_id };
  }

  const plainText = rawText.trim().slice(0, 500);
  return {
    ok: false,
    error: describeFailure(
      res.status,
      parsed,
      plainText || `HTTP ${res.status}`,
    ),
  };
}

export type SmsStatusResult =
  | {
      ok: true;
      status: string;
      description: string | null;
      cost: string | null;
      parts: string | null;
    }
  | { ok: false; error: string };

type AfroStatusBody = {
  acknowledge?: string;
  response?:
    | string
    | {
        messageId?: string;
        status?: string;
        description?: string;
        cost?: string;
        parts?: string;
        errors?: unknown;
        message?: string;
      };
};

export async function getSmsStatus(
  messageId: string,
): Promise<SmsStatusResult> {
  assertConfigured();

  const url = new URL("https://api.afromessage.com/api/status");
  url.searchParams.set("id", messageId);

  let res: Response;
  try {
    res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${env.AFROMESSAGE_API_TOKEN}`,
        "Content-Type": "application/json",
      },
    });
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  if (res.status === 429) {
    return {
      ok: false,
      error: "AfroMessage status is rate-limited (30/min). Try again shortly.",
    };
  }

  const rawText = await res.text();

  let parsed: AfroStatusBody | null = null;
  try {
    parsed = JSON.parse(rawText) as AfroStatusBody;
  } catch {
    parsed = null;
  }

  if (
    parsed?.acknowledge === "success" &&
    parsed.response &&
    typeof parsed.response === "object" &&
    typeof parsed.response.status === "string"
  ) {
    return {
      ok: true,
      status: parsed.response.status,
      description: parsed.response.description ?? null,
      cost: parsed.response.cost ?? null,
      parts: parsed.response.parts ?? null,
    };
  }

  const plainText = rawText.trim().slice(0, 500);
  return {
    ok: false,
    error: describeFailure(
      res.status,
      parsed as AfroResponseBody | null,
      plainText || `HTTP ${res.status}`,
    ),
  };
}
