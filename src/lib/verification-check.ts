"use client";

import { VerifyError } from "@/lib/verification";

/**
 * The combined seller check when the server uses Paystack: BVN, bank account and selfie in one step.
 * Paystack answers a few minutes later, so the page asks for the result now and then.
 */
export type CheckState = {
  state: "none" | "checking" | "passed" | "failed";
  /** Why it failed, in plain words. */
  reason: string | null;
  bankName: string | null;
  accountLast4: string | null;
};

async function call<T>(init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch("/api/verification/check", { ...init, headers: { Accept: "application/json", ...init?.headers }, cache: "no-store" });
  } catch {
    throw new VerifyError("No internet connection. Please check and try again.", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    throw new VerifyError(Object.values(errors)[0]?.[0] ?? body?.message ?? "Something went wrong. Please try again.", res.status, errors);
  }
  return body as T;
}

export async function getCheck() {
  return (await call<{ data: CheckState }>()).data;
}

export type CheckForm = { bvn: string; firstName: string; lastName: string; bankCode: string; accountNumber: string };

export async function submitCheck(f: CheckForm, selfie: Blob) {
  const form = new FormData();
  form.set("number", f.bvn);
  form.set("first_name", f.firstName.trim());
  form.set("last_name", f.lastName.trim());
  form.set("bank_code", f.bankCode);
  form.set("account_number", f.accountNumber);
  form.set("selfie", selfie, "selfie.jpg");
  form.set("consent", "1");
  return (await call<{ data: CheckState }>({ method: "POST", body: form })).data;
}
