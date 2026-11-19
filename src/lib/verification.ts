"use client";

/**
 * Getting paid (verification), through our /api/verification routes (which add the login token):
 * BVN + a selfie taken on the spot, a bank account in the same name, then our team approves.
 */

export type VerificationStatus = {
  isVerified: boolean;
  identity:
    | { status: "approved"; type: "bvn" | "nin"; last4: string; name: string; verifiedAt: string }
    /** pending: passed the automatic checks, our team is looking at the selfie. */
    | { status: "pending"; type: "bvn" | "nin"; last4: string; name: string; submittedAt: string | null; reason: null }
    | { status: "rejected"; type: "bvn" | "nin"; last4: string; name: null; submittedAt: string | null; reason: string | null }
    | null;
  payoutAccount: { bankName: string; last4: string; accountName: string } | null;
  /** Approved, the selfie becomes their business page's profile picture. */
  hasBusiness?: boolean;
};

export type Bank = { code: string; name: string };

export class VerifyError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "VerifyError";
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { Accept: "application/json", ...init?.headers }, cache: "no-store" });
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

const json = (data: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

export async function getStatus() {
  return (await call<{ data: VerificationStatus }>("/api/verification")).data;
}

export async function getBanks() {
  return (await call<{ data: Bank[] }>("/api/verification/banks")).data;
}

export async function submitIdentity(bvn: string, selfie: Blob) {
  const form = new FormData();
  form.set("type", "bvn");
  form.set("number", bvn);
  form.set("selfie", selfie, "selfie.jpg");
  form.set("consent", "1");
  return call<{ message: string; data: VerificationStatus }>("/api/verification/identity", { method: "POST", body: form });
}

export async function lookupAccount(bankCode: string, accountNumber: string) {
  return call<{ accountName: string; matches: boolean | null }>(
    "/api/verification/account/lookup",
    json({ bank_code: bankCode, account_number: accountNumber }),
  );
}

export async function saveAccount(bankCode: string, accountNumber: string) {
  return call<{ message: string; data: VerificationStatus }>(
    "/api/verification/account",
    json({ bank_code: bankCode, account_number: accountNumber }),
  );
}
