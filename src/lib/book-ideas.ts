"use client";

import { call, json } from "./site-builder";
import type { SermonBook } from "./sermon-books";

export type IdeaKind = { key: string; label: string; note: string; example: string };

/** The kinds of book the AI can write. The keys are the ones the server knows. */
export const IDEA_KINDS: IdeaKind[] = [
  { key: "story", label: "Story or fiction", note: "Characters, a problem and an ending.", example: "A girl in Akure finds a map in her late grandmother's trunk and follows it to a village that was lost for fifty years." },
  { key: "children", label: "Children's book", note: "Short, gentle and with a lesson.", example: "A small goat who is afraid of the dark learns that the night has friends too. For children aged 4 to 7." },
  { key: "devotional", label: "Devotional or Christian teaching", note: "Readings that help people grow in faith.", example: "Thirty days of short devotionals on trusting God in hard seasons, for young adults." },
  { key: "memoir", label: "Memoir or life story", note: "Your own story in your own voice.", example: "I grew up in Ondo, lost my father at twelve, sold bread to pay school fees, and became a nurse in Lagos. Write the real events here." },
  { key: "science", label: "Science and technology", note: "Explains ideas clearly with everyday examples.", example: "How electricity reaches our homes, why light goes off, and how solar panels work, explained simply for secondary school students." },
  { key: "health", label: "Health, medicine and nursing", note: "General education, not medical advice.", example: "A guide for nursing students on caring for a patient with malaria, from admission to going home." },
  { key: "study", label: "Study guide or exam preparation", note: "Key ideas, worked examples and practice questions.", example: "Biology revision for WAEC: cells, genetics and ecology, with practice questions and answers." },
  { key: "mechanics", label: "Cars, machines and mechanics", note: "How machines work, care and fault finding.", example: "How a petrol car engine works, how to service it, and how to tell what the warning signs mean." },
  { key: "howto", label: "Practical skills and how-to", note: "Home repair, cooking, farming, crafts and more.", example: "How to start a small poultry farm with 200 birds: housing, feeding, vaccines and selling." },
  { key: "travel", label: "Travel, visas and moving abroad", note: "Plan a trip or a move step by step.", example: "How to plan a trip abroad quickly and cheaply: passport, visa, booking flights, money and staying safe." },
  { key: "abroad", label: "Studying abroad and careers", note: "Courses, scholarships, visas and jobs.", example: "How a Nigerian graduate can get a master's degree in the UK: choosing a course, funding, applying and the student visa." },
  { key: "business", label: "Business and money", note: "Start a business, save and manage money.", example: "How to start and grow a small business with little money, and keep records that work." },
  { key: "selfhelp", label: "Personal growth and relationships", note: "Habits, confidence, marriage, family and work.", example: "Building good habits when life is busy: sleep, money, time and faith." },
  { key: "other", label: "Anything else", note: "Any other subject you want to write about.", example: "Describe your idea here." },
];

export const IDEA_TONES = [
  { key: "warm", label: "Warm and friendly" },
  { key: "simple", label: "Simple and clear" },
  { key: "professional", label: "Professional" },
  { key: "inspiring", label: "Inspiring" },
  { key: "playful", label: "Light and playful" },
] as const;

export const IDEA_LENGTHS = [
  { key: "short", label: "Short", note: "About 5 chapters" },
  { key: "standard", label: "Standard", note: "About 8 chapters" },
  { key: "long", label: "Long", note: "About 12 chapters" },
] as const;

export type IdeaInput = { kind: string; idea: string; title?: string; author?: string; audience?: string; tone: string; length: string };

/** Starts a book from an idea. The plan arrives in the background. */
export const startIdeaBook = (input: IdeaInput) =>
  call<{ data: SermonBook }>("/api/me/books/ai", json("POST", { kind: input.kind, idea: input.idea, title: input.title || undefined, author: input.author || undefined, audience: input.audience || undefined, tone: input.tone, length: input.length })).then((r) => r.data);

/** Plans a book started from an idea again. */
export const replanIdeaBook = (id: number) => call<{ data: SermonBook }>(`/api/me/books/${id}/ai/replan`, json("POST")).then((r) => r.data);
