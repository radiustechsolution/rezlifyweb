import { call, json } from "./site-builder";

/** A discount code, as its author sees it. */
export type MyCode = { id: number; code: string; percent: number; endsOn: string | null; maxUses: number | null; used: number; working: boolean; showOnSite?: boolean };
/** What a reader's code does to the price. Amounts are kobo. */
export type CodeCheck = { code: string; percent: number; original: number; off: number; final: number };

export const fetchCodes = (bookId: number) => call<{ data: MyCode[] }>(`/api/me/books/${bookId}/codes`).then((r) => r.data);
export const makeCode = (bookId: number, input: { code: string; percent: number; endsOn: string; maxUses: string }) =>
  call<{ data: MyCode }>(`/api/me/books/${bookId}/codes`, json("POST", { code: input.code, percent: input.percent, ends_on: input.endsOn || null, max_uses: input.maxUses ? Number(input.maxUses) : null })).then((r) => r.data);
export const removeCode = (bookId: number, id: number) => call<{ data: MyCode[] }>(`/api/me/books/${bookId}/codes/${id}`, { method: "DELETE" }).then((r) => r.data);
export const checkCode = (token: string, code: string) => call<{ data: CodeCheck }>(`/api/buy/${token}/code`, json("POST", { code })).then((r) => r.data);
/** Show a code as the offer on the author's website (only one per book), or stop showing it. */
export const showCode = (bookId: number, id: number, on: boolean) =>
  call<{ data: MyCode[] }>(`/api/me/books/${bookId}/codes/${id}`, json("PATCH", { show_on_site: on })).then((r) => r.data);
