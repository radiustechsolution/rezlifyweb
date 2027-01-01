/** Rezlify AI in the browser: its data and the calls to /api/me/rezai. */

export type RezProject = {
  id: string;
  title: string;
  status: "working" | "ready" | "failed";
  step: "design" | "pages" | "photos" | "plan" | null;
  /** A plan is waiting to be approved. */
  plan_open?: boolean;
  pages: { file: string; done: boolean }[];
  messages: { from: "you" | "ai"; text: string; at?: string; label?: string; version?: number; kind?: "plan" | "edit" | "proposal" }[];
  /** Pictures on the website, or arriving for the one being built. */
  photos?: string[];
  /** Every page of the version on show, the home page first. */
  site_pages?: string[];
  error: string | null;
  version: number;
  can_undo: boolean;
  preview_url: string | null;
  site: { name: string; url: string; status: "live" | "taken_down" | "removed"; new_messages?: number } | null;
  unpublished_changes: boolean;
  left_today?: number;
};

/** One filled-in form from the published website. */
export type RezEnquiry = { id: string; form: string; fields: [string, string][]; is_new: boolean; created_at: string };

/** Credits for money: packs, and a monthly plan. Null or missing when nothing is on sale. */
export type RezPack = { id: "small" | "medium" | "large"; price: number; credits: number };
export type RezOffer = { packs: RezPack[]; plan: { price: number; credits: number } | null };

/** Their monthly plan. `renews` is true when a saved card is charged each month. */
export type RezPlan = { price: number; credits: number; renews: boolean; until: string };

export type RezList = {
  projects: RezProject[];
  /** Free credits that can be used today. */
  left_today: number;
  /** Credits paid for, from the plan and packs. */
  paid_left?: number;
  costs?: { new: number; change: number };
  offer?: RezOffer | null;
  plan?: RezPlan | null;
  free_returns?: "tomorrow" | "next month" | null;
  domain: string;
};

export const creditCount = (n: number) => `${n} ${n === 1 ? "credit" : "credits"}`;

/** Everything they can build with right now. */
export const creditsNow = (list: RezList) => list.left_today + (list.paid_left ?? 0);

/** What they have, in words. */
export function creditsLeft(list: RezList): string {
  const paid = list.paid_left ?? 0;
  if (paid === 0) return list.left_today > 0 ? `${list.left_today} free ${list.left_today === 1 ? "credit" : "credits"} today` : "No credits left";
  return `${creditCount(creditsNow(list))} left`;
}

export class RezError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public offer?: RezOffer,
  ) {
    super(message);
  }
}

export async function rez<T>(path = "", method = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/me/rezai${path}`, {
      method,
      cache: "no-store",
      headers: { Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new RezError("No internet connection. Please check and try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const first = Object.values((data?.errors ?? {}) as Record<string, string[]>)[0]?.[0];
    throw new RezError(first ?? data?.message ?? "Something went wrong. Please try again.", res.status, data?.code, data?.top_up);
  }
  return data.data as T;
}

/** Sends one picture and returns the id to send with the next request. */
export async function rezPicture(picture: File): Promise<string> {
  const form = new FormData();
  form.append("photo", picture);
  let res: Response;
  try {
    res = await fetch("/api/me/rezai/pictures", { method: "POST", headers: { Accept: "application/json" }, body: form });
  } catch {
    throw new RezError("No internet connection. Please check and try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const first = Object.values((data?.errors ?? {}) as Record<string, string[]>)[0]?.[0];
    throw new RezError(first ?? data?.message ?? "The picture could not be added. Please try again.", res.status, data?.code);
  }
  return data.data.id as string;
}

/** "about-us.html" as a person would say it. */
export function pageName(file: string): string {
  if (file === "index.html") return "Home";
  return file.replace(/\.html$/, "").replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase());
}

/** What is being written, in everyday words. */
export function stepName(file: string): string {
  if (file === "index.html") return "Writing the home page";
  if (file.endsWith(".html")) return `Writing the ${file.replace(/\.html$/, "").split("/").pop()?.replace(/[-_]/g, " ")} page`;
  if (file.endsWith(".css")) return "Styling it";
  if (file.endsWith(".js")) return "Adding the finishing touches";
  return `Writing ${file}`;
}

/** A website's name for lists and the top bar: the request, without the answers added under it. */
export function shortTitle(title: string): string {
  return title.split(/\s(?:Look and feel|Colour|Main thing visitors should do|Size|Name and contact details)\b/)[0].replace(/[\s:,…]+$/, "") || title;
}

/** What a person chose when they first arrived. `done` is false until the setup screens are finished. */
export type RezProfile = { done: boolean; theme: "light" | "dark"; news: boolean; role: string | null; team: string | null };
