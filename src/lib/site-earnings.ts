"use client";

import { call } from "./site-builder";

/** What the business earns from website orders customers paid online. Money is in kobo. */
export type Earnings = {
  waiting: number;
  onItsWay: number;
  paidOut: number;
  hasBankAccount: boolean;
  refundsDue: number;
  releaseHours: number;
  recent: { code: string | null; amount: number; status: "processing" | "successful" | "failed"; sentAt: string | null }[];
};

export const fetchEarnings = () => call<{ data: Earnings }>("/api/me/site/earnings").then((r) => r.data);

/** Everything the person earns: website orders and book sales together. Money is in kobo. */
export type AllEarnings = {
  waiting: number;
  onItsWay: number;
  paidOut: number;
  hasBankAccount: boolean;
  idApproved?: boolean;
  hasWebsite: boolean;
  refundsDue: number;
  releaseHours: number;
  bookReleaseHours: number;
  website: { waiting: number; onItsWay: number; paidOut: number };
  books: { waiting: number; onItsWay: number; paidOut: number; sold: number };
  events?: { waiting: number; onItsWay: number; paidOut: number; sold: number };
  eventReleaseWhen?: "after_event" | "after_sale";
  eventReleaseHours?: number;
  recent: { source: "website" | "book" | "event"; label: string | null; amount: number; status: "processing" | "successful" | "failed"; at: string | null }[];
};

export const fetchAllEarnings = () => call<{ data: AllEarnings }>("/api/me/earnings").then((r) => r.data);
