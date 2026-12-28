"use client";

import { useEffect, useState } from "react";
import { openPaystack } from "@/lib/site-publishing";

import { isFeeField } from "./property-fields";

export { isFeeField };
export { FEE_FIELDS, FEE_LABELS, priceLabel } from "./property-fields";

/** What posting a property costs, in naira (0 = free, null while loading). */
export function usePostingFee(enabled: boolean): number | null {
  const [fee, setFee] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    fetch("/api/property/fee", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((b: { data: { price: number } }) => live && setFee(b.data.price))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [enabled]);
  return fee;
}

async function post(path: string) {
  const res = await fetch(path, { method: "POST", headers: { Accept: "application/json" } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.message ?? "That didn't work. Please try again.");
  return body.data;
}

/** Pay the posting fee for one ad. True once Paystack's word has reached us. */
export async function payToPublish(id: string): Promise<boolean> {
  const started: { paid: boolean; url?: string; accessCode?: string } = await post(`/api/me/listings/${id}/fee`);
  if (started.paid) return true;
  const outcome = await openPaystack({ url: started.url!, accessCode: started.accessCode! });
  if (outcome !== "paid") return false;
  for (let i = 0; i < 6; i++) {
    if ((await post(`/api/me/listings/${id}/fee/check`)).paid) return true;
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

export const checkFee = (id: string): Promise<{ paid: boolean }> => post(`/api/me/listings/${id}/fee/check`);
export const confirmAvailable = (id: string) => post(`/api/me/listings/${id}/still-available`);
