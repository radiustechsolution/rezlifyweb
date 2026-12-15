import { call, json } from "./site-builder";

/** What a reader sees before buying. */
export type BookOffer = { title: string; subtitle: string | null; author: string | null; price: number; hasCover: boolean; hasCodes?: boolean; rating?: number | null; ratingCount?: number };
export type SaleCheck = { status: string; paid: boolean; title: string | null; downloadPath: string | null };
/** What the author sees about selling a book. */
export type MySale = { price: number | null; buyPath: string | null; sold: number; earned: number; recent: { paidAt: string | null; buyer: string; authorAmount: number }[] };

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
/** Amounts from the API are in kobo. */
export const nairaFromKobo = (kobo: number) => naira(Math.round(kobo / 100));

export const fetchOffer = (token: string) => call<{ data: BookOffer }>(`/api/buy/${token}`).then((r) => r.data);
export const startBuying = (token: string, input: { name: string; email: string; code?: string }) =>
  call<{ data: { url: string; reference: string } }>(`/api/buy/${token}`, json("POST", { name: input.name || null, email: input.email, code: input.code || null })).then((r) => r.data);
export const checkSale = (reference: string) => call<{ data: SaleCheck }>(`/api/book-sales/${reference}/check`, json("POST", {})).then((r) => r.data);

export const fetchMySale = (bookId: number) => call<{ data: MySale }>(`/api/me/books/${bookId}/sale`).then((r) => r.data);
export const saveSalePrice = (bookId: number, price: number | null) => call<{ data: MySale }>(`/api/me/books/${bookId}/sale`, json("PUT", { price })).then((r) => r.data);
