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
