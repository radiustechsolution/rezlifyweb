"use client";

/**
 * The feed: posts by people (requests, questions) and by business pages (their work, new stock).
 * Through our /api/feed and /api/posts routes, which add the login token and call Laravel.
 */

export type PostAuthor =
  | { type: "business"; name: string; slug: string; kind: "shop" | "artisan" | "professional"; avatarUrl: string | null; isVerified: boolean; isCacVerified: boolean }
  | { type: "person"; id: string; name: string; avatarUrl: string | null; isVerified: boolean };

export type Post = {
  id: string;
  body: string | null;
  photos: { url: string; width: number | null; height: number | null }[];
  trade: { slug: string; name: string; group: string } | null;
  place: string;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
  likedByMe: boolean;
  hidden: boolean;
  mine: boolean;
  author: PostAuthor;
};

export type PostComment = {
  id: number;
  body: string;
  createdAt: string;
  mine: boolean;
  canDelete: boolean;
  /** Written by whoever posted. */
  byPostAuthor: boolean;
  author: {
    id: string;
    name: string;
    avatarUrl: string | null;
    isVerified: boolean;
    business: { name: string; slug: string; kind: "shop" | "artisan" | "professional" } | null;
  };
};

export type FeedFilters = { from?: "business" | "people" | ""; state?: string; city?: string; trade?: string };

export type FeedPage = { data: Post[]; nextCursor: string | null };

export const MAX_PHOTOS = 6;

export class FeedError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors: Record<string, string[]> = {},
    public code?: string,
  ) {
    super(message);
    this.name = "FeedError";
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { Accept: "application/json", ...init?.headers }, cache: "no-store" });
  } catch {
    throw new FeedError("No internet connection. Please check and try again.", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    const first = Object.values(errors)[0]?.[0];
    throw new FeedError(first ?? body?.message ?? "Something went wrong. Please try again.", res.status, errors, body?.code);
  }
  return body as T;
}

export function fetchFeed(filters: FeedFilters, cursor?: string | null): Promise<FeedPage> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v) q.set(k, v);
  if (cursor) q.set("cursor", cursor);
  return call<FeedPage>(`/api/feed?${q}`);
}

export async function createPost(form: FormData): Promise<Post> {
  return (await call<{ data: Post }>("/api/posts", { method: "POST", body: form })).data;
}

export async function deletePost(id: string): Promise<void> {
  await call(`/api/posts/${id}`, { method: "DELETE" });
}

export async function setLiked(id: string, liked: boolean): Promise<{ liked: boolean; likesCount: number }> {
  return (await call<{ data: { liked: boolean; likesCount: number } }>(`/api/posts/${id}/like`, { method: liked ? "POST" : "DELETE" })).data;
}

export function fetchComments(id: string, cursor?: string | null): Promise<{ data: PostComment[]; nextCursor: string | null; count: number }> {
  return call(`/api/posts/${id}/comments${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`);
}

export function addComment(id: string, body: string): Promise<{ data: PostComment; count: number }> {
  return call(`/api/posts/${id}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body }) });
}

export function deleteComment(id: number): Promise<{ count: number }> {
  return call(`/api/comments/${id}`, { method: "DELETE" });
}
