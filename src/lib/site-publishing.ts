import { call, json } from "./site-builder";

/** Where a website stands on paying: draft (never published), live, ending (due soon), grace (just past), paused (offline) or unpaid (published before, no payment on file). */
export type PublishState = "draft" | "live" | "ending" | "grace" | "paused" | "unpaid";

export type PublishingSite = { id: string; title: string; name: string | null; state: PublishState; paidUntil: string | null; daysLeft: number | null };

export type Publishing = {
  /** Naira, for the months below. */
  price: number;
  months: number;
  graceDays: number;
  /** Nothing to pay: a team account, or payment is switched off. */
  free: boolean;
  charging: boolean;
  limit: number;
  sites: PublishingSite[];
};

export type PublishPayment = { reference: string; amount: number; accessCode: string; url: string; email: string };

export type PaymentStatus = "pending" | "paid" | "failed";

export const fetchPublishing = () => call<{ data: Publishing }>("/api/me/site/publishing").then((r) => r.data);

/** One payment for one or more websites. */
export const startPublishPayment = (siteIds: string[]) => call<{ data: PublishPayment }>("/api/me/site/publish-payments", json("POST", { site_ids: siteIds })).then((r) => r.data);

/** Asks Paystack again. `status` is "paid" once the money is in and the websites are covered. */
export const checkPublishPayment = (reference: string) =>
  call<{ data: Publishing & { status: PaymentStatus } }>(`/api/me/site/publish-payments/${encodeURIComponent(reference)}/check`, json("POST")).then((r) => r.data);

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Words for a website's state, for the owner. */
export function stateLabel(s: PublishingSite): { label: string; tone: "good" | "warn" | "bad" | "plain" } {
  switch (s.state) {
    case "live":
      return { label: s.paidUntil ? `Paid until ${new Date(s.paidUntil).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}` : "Live", tone: "good" };
    case "ending":
      return { label: s.daysLeft !== null && s.daysLeft > 0 ? `Ends in ${s.daysLeft} ${s.daysLeft === 1 ? "day" : "days"}` : "Ends today", tone: "warn" };
    case "grace":
      return { label: "Past due. Renew to stay online", tone: "bad" };
    case "paused":
      return { label: "Paused. Visitors can't see it", tone: "bad" };
    case "unpaid":
      return { label: "Needs payment to stay live", tone: "warn" };
    default:
      return { label: "Not published yet", tone: "plain" };
  }
}

const SCRIPT = "https://js.paystack.co/v2/inline.js";

type Pop = { resumeTransaction: (code: string, cb: { onSuccess?: () => void; onCancel?: () => void; onError?: (e: { message?: string }) => void }) => void };

function loadPaystack(): Promise<new () => Pop> {
  const w = window as unknown as { PaystackPop?: new () => Pop };
  if (w.PaystackPop) return Promise.resolve(w.PaystackPop);
  return new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = SCRIPT;
    el.async = true;
    el.onload = () => (w.PaystackPop ? resolve(w.PaystackPop) : reject(new Error("no popup")));
    el.onerror = () => reject(new Error("no popup"));
    document.head.appendChild(el);
  });
}

/**
 * Opens Paystack's payment window on top of the page. Resolves "paid" when they finish, "closed" if they close it.
 * If the window can't load (blocked, offline), sends them to Paystack's own page instead; they come back to the callback address.
 */
export async function openPaystack(p: Partial<PublishPayment> & Pick<PublishPayment, "url" | "accessCode">): Promise<"paid" | "closed" | "redirected"> {
  let Pop: new () => Pop;
  try {
    Pop = await loadPaystack();
  } catch {
    window.location.assign(p.url);
    return "redirected";
  }
  return new Promise((resolve) => {
    try {
      new Pop().resumeTransaction(p.accessCode, { onSuccess: () => resolve("paid"), onCancel: () => resolve("closed"), onError: () => resolve("closed") });
    } catch {
      window.location.assign(p.url);
      resolve("redirected");
    }
  });
}

/** Waits until Paystack's word has reached us (usually seconds): checks a few times, then gives up with the last answer. */
export async function waitForPayment(reference: string) {
  let last = await checkPublishPayment(reference);
  for (let i = 0; i < 6 && last.status === "pending"; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    last = await checkPublishPayment(reference);
  }
  return last;
}
