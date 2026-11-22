"use client";

/**
 * Packages: ready-made offers at a fixed price, for online work ("Logo starter: ₦25,000, 3 days,
 * 2 changes"). Buying one makes a booking that's already priced; the customer pays straight away.
 */

export type ServicePackage = {
  id: number;
  trade: { slug: string; name: string; group: string | null };
  title: string;
  description: string;
  includes: string[];
  /** Whole naira. */
  price: number;
  deliveryDays: number;
  revisions: number;
  /** Owner only. */
  active?: boolean;
};

export type MyPackages = {
  data: ServicePackage[];
  max: number;
  canSell: boolean;
  whyNot: string | null;
  trades: { slug: string; name: string }[];
  minPrice: number;
};

export type PackageInput = {
  trade: string;
  title: string;
  description: string;
  includes: string[];
  price: number;
  delivery_days: number;
  revisions: number;
  active?: boolean;
};

export class PackageError extends Error {
  constructor(
    message: string,
    public errors: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers }, cache: "no-store" });
  } catch {
    throw new PackageError("No internet connection. Please try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    throw new PackageError(Object.values(errors)[0]?.[0] ?? body?.message ?? "Something went wrong. Please try again.", errors);
  }
  return body as T;
}

export const fetchMyPackages = () => call<MyPackages>("/api/me/packages");

export const savePackage = (input: PackageInput, id?: number) =>
  call<{ data: ServicePackage; message: string }>(id ? `/api/me/packages/${id}` : "/api/me/packages", { method: id ? "PATCH" : "POST", body: JSON.stringify(input) });

export const deletePackage = (id: number) => call<{ message: string }>(`/api/me/packages/${id}`, { method: "DELETE" });

export const orderPackages = (ids: number[]) => call<{ data: ServicePackage[] }>("/api/me/packages/order", { method: "POST", body: JSON.stringify({ ids }) });

export const buyPackage = (id: number, note: string) =>
  call<{ data: { id: string }; message: string }>(`/api/packages/${id}/buy`, { method: "POST", body: JSON.stringify({ note }) });

export const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

export const changesLabel = (n: number) => (n === 0 ? "No changes" : `${n} round${n === 1 ? "" : "s"} of changes`);
