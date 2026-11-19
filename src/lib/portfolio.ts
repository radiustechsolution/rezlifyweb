"use client";

/**
 * Portfolio: a business's best work (up to 10 projects, up to 8 photos each).
 * Through our /api/me/portfolio routes, which add the login token and call Laravel.
 */

export type PortfolioPhoto = { id: number; url: string; width: number | null; height: number | null };

export type PortfolioProject = {
  id: number;
  title: string;
  description: string | null;
  trade: { slug: string; name: string; group: string } | null;
  link: string | null;
  linkHost: string | null;
  /** "2026-09" */
  completedOn: string | null;
  /** Done for a customer through Rezlify. */
  verified: boolean;
  photos: PortfolioPhoto[];
};

export type MyPortfolio = {
  data: PortfolioProject[];
  max: number;
  maxPhotos: number;
  shop: { slug: string; name: string; trades: string[] };
};

export class PortfolioError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "PortfolioError";
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { Accept: "application/json", ...init?.headers }, cache: "no-store" });
  } catch {
    throw new PortfolioError("No internet connection. Please check and try again.", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    const first = Object.values(errors)[0]?.[0];
    throw new PortfolioError(first ?? body?.message ?? "Something went wrong. Please try again.", res.status, errors);
  }
  return body as T;
}

export const fetchMyPortfolio = () => call<MyPortfolio>("/api/me/portfolio");

export async function saveProject(form: FormData, id?: number): Promise<PortfolioProject> {
  return (await call<{ data: PortfolioProject }>(id ? `/api/me/portfolio/${id}` : "/api/me/portfolio", { method: "POST", body: form })).data;
}

export async function deleteProject(id: number): Promise<void> {
  await call(`/api/me/portfolio/${id}`, { method: "DELETE" });
}

export async function reorderProjects(ids: number[]): Promise<PortfolioProject[]> {
  return (
    await call<{ data: PortfolioProject[] }>("/api/me/portfolio/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    })
  ).data;
}

/** "September 2026" from "2026-09". */
export function monthLabel(ym: string | null): string | null {
  if (!ym) return null;
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
}
