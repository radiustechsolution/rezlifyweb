import { call, json } from "./site-builder";
import { readerHeader } from "./public-book";

export type Review = { name: string; rating: number; comment: string | null; createdAt: string };
export type ReviewList = { average: number | null; count: number; reviews: Review[]; canReview: boolean; mine: { name: string; rating: number; comment: string | null } | null };
export type ManagedReview = Review & { id: number; hidden: boolean };
export type ManagedList = { average: number | null; count: number; reviews: ManagedReview[] };

const readerHeaders = (pin: string): Record<string, string> => ({ ...(pin ? { "X-Book-Pin": pin } : {}), ...readerHeader() });

/** The reviews a reader sees on a shared book. */
export const fetchReviews = (token: string, pin: string) => call<{ data: ReviewList }>(`/api/read/${token}/reviews`, { headers: readerHeaders(pin) }).then((r) => r.data);

/** Leaves a review, or changes the one this reader left before. */
export const sendReview = (token: string, pin: string, input: { name: string; rating: number; comment: string }) =>
  call<{ data: ReviewList }>(`/api/read/${token}/reviews`, { ...json("POST", input), headers: readerHeaders(pin) }).then((r) => r.data);

/** Every review of the author's own book, hidden ones too. */
export const fetchManagedReviews = (bookId: number) => call<{ data: ManagedList }>(`/api/me/books/${bookId}/reviews`).then((r) => r.data);

export const hideReview = (bookId: number, reviewId: number, hidden: boolean) =>
  call<{ data: ManagedList }>(`/api/me/books/${bookId}/reviews/${reviewId}`, json("PUT", { hidden })).then((r) => r.data);
