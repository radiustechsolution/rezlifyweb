"use client";

import { useEffect } from "react";
import { recordInterest } from "@/lib/interests";

/** Invisible: notes a search, a category visit or an ad view, to tailor the home page. */
export function TrackInterest({ search, category, view }: { search?: string; category?: string; view?: string }) {
  useEffect(() => {
    if (search) recordInterest("search", search);
    if (category) recordInterest(view ? "view" : "category", category);
  }, [search, category, view]);
  return null;
}
