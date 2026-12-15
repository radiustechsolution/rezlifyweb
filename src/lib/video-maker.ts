"use client";

import { call, json } from "./site-builder";

export type VideoKind = { key: string; label: string; note: string; example: string };

/** The kinds of video the AI can write. The keys are the ones the server knows. */
export const VIDEO_KINDS: VideoKind[] = [
  { key: "tip", label: "Tip or how-to", note: "Useful advice in a few short steps.", example: "3 ways to save money as a student" },
  { key: "promo", label: "Product or menu promo", note: "Only the prices and details you give are used.", example: "New cake menu at Grace Bakery, Akure. Birthday cakes from 15,000 naira, delivery within the town. Call 0800 000 0000" },
  { key: "announcement", label: "Announcement or event invite", note: "Only the date, time and place you give are used.", example: "Youth conference, Saturday 10am at Rock Hall, Ondo road. Theme: Rise. Free entry" },
  { key: "testimony", label: "Testimony or customer review", note: "Uses only what you tell it, in your words.", example: "My customer Ada said her wedding cake arrived on time, tasted great and her guests asked who made it" },
  { key: "scripture", label: "Scripture and encouragement", note: "The verse is copied from the King James Version.", example: "Encouragement for someone going through a hard week" },
  { key: "quote", label: "Quote or motivation", note: "Short, original, encouraging lines.", example: "Motivation for people starting a small business this year" },
  { key: "story", label: "Story", note: "A short story, one moment per scene.", example: "A girl walks home through the rain after losing her job, and meets someone who changes her week" },
  { key: "excerpt", label: "Book trailer or excerpt", note: "Uses the author's own words from the passage.", example: "Paste a gripping passage from your book here, then add the book's title and where to buy it" },
  { key: "greeting", label: "Birthday or greeting", note: "Names and details come only from you.", example: "Happy birthday to my mother, Mrs Bisi Adeyemi, 60 years today. Love, Tunde" },
  { key: "fact", label: "Did you know", note: "Only well-known, true facts.", example: "Interesting facts about honey bees" },
];

export const VIDEO_LENGTHS = [
  { key: 15, label: "15 seconds", note: "About 4 scenes" },
  { key: 30, label: "30 seconds", note: "About 6 scenes" },
  { key: 60, label: "60 seconds", note: "About 10 scenes" },
] as const;

export type StyleKey = "clean" | "bold" | "warm" | "story";

export const VIDEO_STYLES: { key: StyleKey; label: string; note: string }[] = [
  { key: "clean", label: "Clean", note: "White caption bar. Tips, how-to." },
  { key: "bold", label: "Bold", note: "Big words, brand colour. Promos." },
  { key: "warm", label: "Warm", note: "Soft panel, serif. Church, events." },
  { key: "story", label: "Story", note: "Centred lines, dark clip. Stories." },
];

export type Clip = { id: number; thumb: string; url: string; width: number | null; height: number | null; duration: number; alt: string; photographer: string; pageUrl: string | null };
export type ScriptScene = { text: string; search: string; by: string | null; seconds: number };
export type Script = { title: string; scenes: ScriptScene[]; end: string };

/** The AI writes the scenes of a video. Errors carry a sentence the person can read. */
export const writeScript = (input: { kind: string; prompt: string; length: number }) =>
  call<{ data: Script }>("/api/me/videos/script", json("POST", input)).then((r) => r.data);

/** One page of free stock clips. A 503 means they are not switched on. */
export const searchClips = (q: string, page = 1) =>
  call<{ data: Clip[]; page: number; hasMore: boolean }>(`/api/me/videos/clips?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page) })}`);

export type Photo = { id: string; thumb: string; url: string; alt: string; photographer: string; photographerUrl: string | null; pageUrl: string | null; downloadLocation: string };

/** One page of free photos of people and places. A 503 means they are not switched on. */
export const searchPhotos = (q: string, page = 1) =>
  call<{ data: Photo[]; page: number; hasMore: boolean }>(`/api/me/videos/photos?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page) })}`);

/** The photo service asks to be told when a photo is used. */
export const trackPhoto = (downloadLocation: string) => call<unknown>("/api/me/videos/photos/track", json("POST", { download_location: downloadLocation })).catch(() => undefined);
