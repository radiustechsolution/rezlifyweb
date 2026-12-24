/** Extra AI tries: any screen that is refused for lack of free ones hands the answer here, and the pay box opens. */

export type TopUpOffer = { feature: string; uses: number; price: number };

export const TOP_UP_EVENT = "rezlify:ai-top-up";

/** Give this the body of a failed answer. It does nothing unless extra tries are on offer. */
export function offerTopUp(body: unknown) {
  const offer = (body as { top_up?: TopUpOffer } | null)?.top_up;
  if (typeof window !== "undefined" && offer?.feature) window.dispatchEvent(new CustomEvent<TopUpOffer>(TOP_UP_EVENT, { detail: offer }));
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? "Something went wrong. Please try again.");
  return json.data as T;
}

export const startTopUp = (feature: string) => post<{ reference: string; url: string; access_code: string; uses: number; price: number }>("/api/me/ai-top-ups", { feature });

export const checkTopUp = (reference: string) => post<{ status: string; paid: boolean; left: number }>(`/api/me/ai-top-ups/${encodeURIComponent(reference)}/check`, {});

/** Paystack's word usually arrives within seconds: ask a few times. */
export async function waitForTopUp(reference: string) {
  let last = await checkTopUp(reference);
  for (let i = 0; i < 6 && !last.paid; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    last = await checkTopUp(reference);
  }
  return last;
}
