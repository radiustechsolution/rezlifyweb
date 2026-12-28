"use client";

import { useEffect, useState } from "react";
import { openPaystack } from "@/lib/site-publishing";

export type SponsorPackage = { id: number; days: number; price: number };

/** The packages on sale; empty while loading or when staff have switched selling off. */
export function useSponsorPackages(): SponsorPackage[] {
  const [packages, setPackages] = useState<SponsorPackage[]>([]);
  useEffect(() => {
    let live = true;
    fetch("/api/sponsor/packages", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((b: { data: { packages: SponsorPackage[] } }) => live && setPackages(b.data.packages))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return packages;
}

async function post(path: string, body?: object) {
  const res = await fetch(path, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message ?? "That didn't work. Please try again.");
  return data.data;
}

/** "paid" once Paystack's word has reached us, "waiting" if paid but not yet confirmed, "no" if closed. */
export async function sponsorAd(id: string, pack: number): Promise<"paid" | "waiting" | "no"> {
  const started: { url: string; accessCode: string; reference: string } = await post(`/api/me/listings/${id}/sponsor`, { package: pack });
  const outcome = await openPaystack({ url: started.url, accessCode: started.accessCode });
  if (outcome !== "paid") return "no";
  for (let i = 0; i < 6; i++) {
    if ((await post(`/api/me/sponsor/${started.reference}/check`)).paid) return "paid";
    await new Promise((r) => setTimeout(r, 2000));
  }
  return "waiting";
}
