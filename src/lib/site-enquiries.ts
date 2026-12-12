"use client";

import { call } from "./site-builder";

export type EnquiryStatus = "new" | "contacted" | "won" | "lost";

export type Enquiry = {
  id: number;
  service: string | null;
  name: string;
  /** Empty for an email signup. */
  phone: string;
  email: string | null;
  wantedOn: string | null;
  wantedTime?: string | null;
  details: string | null;
  status: EnquiryStatus;
  isNew: boolean;
  createdAt: string;
};

export type EnquiryList = { data: Enquiry[]; counts: Record<EnquiryStatus, number>; unread: number };

export const fetchEnquiries = (status?: EnquiryStatus) => call<EnquiryList>(`/api/me/site/enquiries${status ? `?status=${status}` : ""}`);

export const updateEnquiry = (id: number, input: { status?: EnquiryStatus; read?: boolean }) =>
  call<{ data: Enquiry }>(`/api/me/site/enquiries/${id}`, { method: "PATCH", body: JSON.stringify(input) }).then((r) => r.data);
