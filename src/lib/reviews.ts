"use client";

export type ReviewPhoto = { url: string; width: number | null; height: number | null };

export type Review = {
  id: number;
  rating: number;
  comment: string | null;
  reviewer: { name: string; avatarUrl: string | null };
  /** Set for Buy now reviews: the item bought. */
  item: { id: string; slug: string; title: string } | null;
  /** Set for reviews of an artisan's work: the service booked. */
  service?: { trade: string } | null;
  photos?: ReviewPhoto[];
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
};

export type ReviewSummary = { average: number; count: number; stars: Record<"1" | "2" | "3" | "4" | "5", number> };

export type ReviewsPage = { reviews: Review[]; summary: ReviewSummary; page: number; lastPage: number };

/** Where a list of reviews comes from: everything a person received, or one business's service reviews. */
export type ReviewSource = { kind: "seller"; id: string } | { kind: "shop"; slug: string };

export async function fetchReviews(source: ReviewSource, page = 1): Promise<ReviewsPage> {
  const base = source.kind === "seller" ? `/api/users/${source.id}/reviews` : `/api/shops/${source.slug}/reviews`;
  let res: Response;
  try {
    res = await fetch(`${base}${page > 1 ? `?page=${page}` : ""}`, { headers: { Accept: "application/json" } });
  } catch {
    throw new Error("No internet connection. Please try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.message ?? "We couldn't load reviews.");
  return { reviews: body.data, summary: body.summary, page: body.meta.current_page, lastPage: body.meta.last_page };
}

export async function fetchSellerReviews(sellerId: string, page = 1): Promise<ReviewsPage> {
  return fetchReviews({ kind: "seller", id: sellerId }, page);
}
