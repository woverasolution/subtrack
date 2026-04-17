import type { ZodError } from "zod";

import type { FormState } from "./types";

export function flattenIssues<F extends string>(
  error: ZodError,
): FormState<F>["fieldErrors"] {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !out[key]) out[key] = issue.message;
  }
  return out as FormState<F>["fieldErrors"];
}

export function formValue(fd: FormData, key: string): string {
  const value = fd.get(key);
  return typeof value === "string" ? value : "";
}
