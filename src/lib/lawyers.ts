"use client";

/**
 * Lawyers: checked profiles in the Lawyers directory. They don't take bookings; clients reach
 * them directly. Lawyers pay a flat fee per listing period; clients are never charged.
 */

export type Consult = "in_person" | "online";

/** What everyone sees: facts only (no reviews, ratings or claims). */
export type LawyerPublic = {
  slug: string;
  name: string;
  firm: string | null;
  photoUrl: string | null;
  practiceAreas: string[];
  languages: string[];
  consults: Consult[];
  callYear: number;
  yearsAtBar: number;
  nbaBranch: string;
  city: string | null;
  state: string | null;
  verified: boolean;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
};

export type LawyerPage = {
  data: LawyerPublic[];
  meta: { total: number; page: number; lastPage: number; state: string | null; city: string | null; practiceAreas: string[] };
};

export type MyLawyer = {
  profile: {
    status: "pending" | "approved" | "rejected";
    reason: string | null;
    enrolmentNumber: string;
    callYear: number;
    nbaBranch: string;
    firm: string | null;
    practiceAreas: string[];
    languages: string[];
    consults: Consult[];
    contactPhone: string | null;
    contactEmail: string | null;
    listedUntil: string | null;
    listed: boolean;
    reference: string;
    pendingPayment: { requestedAt: string; amountNaira: number; payerName: string | null } | null;
    lastDeclined: { at: string | null; reason: string | null } | null;
  } | null;
  listing: { feeNaira: number; periodMonths: number; bank: { name: string; accountNumber: string; accountName: string } | null };
  options: { practiceAreas: string[]; languages: string[] };
  canApply: boolean;
};

export const consultLabel: Record<Consult, string> = { in_person: "Meets in person", online: "Consults online" };

export class LawyerError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "LawyerError";
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { Accept: "application/json", ...init?.headers }, cache: "no-store" });
  } catch {
    throw new LawyerError("No internet connection. Please check and try again.", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    const first = Object.values(errors)[0]?.[0];
    throw new LawyerError(first ?? body?.message ?? "Something went wrong. Please try again.", res.status, errors);
  }
  return body as T;
}

export function fetchLawyers(q: { state?: string; city?: string; area?: string; online?: boolean; page?: number }): Promise<LawyerPage> {
  const p = new URLSearchParams();
  if (q.state) p.set("state", q.state);
  if (q.city) p.set("city", q.city);
  if (q.area) p.set("area", q.area);
  if (q.online) p.set("online", "1");
  if (q.page && q.page > 1) p.set("page", String(q.page));
  return call<LawyerPage>(`/api/lawyers?${p}`);
}

export const fetchMyLawyer = async () => (await call<{ data: MyLawyer }>("/api/me/lawyer")).data;

export async function sendLawyerDetails(form: FormData): Promise<MyLawyer> {
  return (await call<{ data: MyLawyer }>("/api/me/lawyer", { method: "POST", body: form })).data;
}

export async function sayIPaid(payerName: string, note: string): Promise<MyLawyer> {
  return (
    await call<{ data: MyLawyer }>("/api/me/lawyer/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payer_name: payerName || null, note: note || null }),
    })
  ).data;
}

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
