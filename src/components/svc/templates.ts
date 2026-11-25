import type { SiteStyle } from "@/lib/site-style";
import type { SiteSection, SiteTemplate } from "@/lib/sites";

/** The Services templates (the shop ones live in components/shop). */
export type SvcTemplate = Exclude<SiteTemplate, `shop-${string}`>;

/**
 * The Services templates: each is a palette, a style and a design for every section, picked
 * from the section library (components/svc/sections.tsx). The owner can change any of it.
 */

export type HeroDesign = "centered" | "split" | "overlap" | "photo";

export type Palette = {
  bg: string;
  soft: string;
  card: string;
  ink: string;
  muted: string;
  line: string;
  /** Dark bands (stats, footer, the Bold hero). */
  dark: string;
  darkSoft: string;
  darkInk: string;
};

export type TemplateSpec = {
  title: string;
  text: string;
  bestFor: string;
  palette: Palette;
  style: Omit<SiteStyle, "spacing"> & { spacing: SiteStyle["spacing"] };
  hero: HeroDesign;
  /** Trust badges under the hero: a quiet line or a coloured band. */
  badges: "line" | "band";
  /** Section headings: a small label over a heading, or a line before it. */
  heading: "label" | "rule";
  /** Big headings in capitals. */
  caps: boolean;
  designs: Partial<Record<SiteSection, string>>;
  /** A sensible order when the template is picked. */
  order: SiteSection[];
};

export const TEMPLATES: Record<SvcTemplate, TemplateSpec> = {
  "svc-clean": {
    title: "Clean",
    text: "Light and calm, soft corners, lots of space.",
    bestFor: "Cleaners, gardeners, solar, AC repair, laundry, tailors",
    palette: { bg: "#FFFFFF", soft: "#F6F8F7", card: "#FFFFFF", ink: "#0B1B13", muted: "#5B6B63", line: "#E3EAE6", dark: "#0B1B13", darkSoft: "#13271D", darkInk: "#EEF4F0" },
    style: { font: "geometric", corners: "soft", buttons: "pill", texture: "grid", spacing: "regular" },
    hero: "centered",
    badges: "line",
    heading: "label",
    caps: false,
    designs: { offerings: "cards", steps: "cards", about: "founder", highlights: "plain", gallery: "grid", testimonials: "cards", reviews: "cards", areas: "chips", faq: "accordion", cta: "panel", request: "split" },
    order: ["offerings", "steps", "about", "highlights", "gallery", "reviews", "testimonials", "areas", "faq", "request", "cta", "contact"],
  },
  "svc-bold": {
    title: "Bold",
    text: "Dark navy, big capitals, strong shapes.",
    bestFor: "Roofers, builders, mechanics, electricians, logistics",
    palette: { bg: "#FFFFFF", soft: "#F5F6FA", card: "#FFFFFF", ink: "#0B1630", muted: "#5C6680", line: "#E4E7EF", dark: "#0B1630", darkSoft: "#14224A", darkInk: "#F1F3F9" },
    style: { font: "bold", corners: "sharp", buttons: "square", texture: "none", spacing: "regular" },
    hero: "split",
    badges: "band",
    heading: "rule",
    caps: true,
    designs: { offerings: "tiles", steps: "line", about: "split", highlights: "band", gallery: "mosaic", testimonials: "score", reviews: "score", areas: "cards", faq: "split", cta: "band", request: "card" },
    order: ["offerings", "highlights", "about", "gallery", "steps", "reviews", "testimonials", "areas", "faq", "request", "cta", "contact"],
  },
  "svc-booking": {
    title: "Booking",
    text: "A request form over the photo, services in big rows.",
    bestFor: "Plumbers, fumigation, laundry pick-up, movers, repairs",
    palette: { bg: "#FFFFFF", soft: "#F6F8FC", card: "#FFFFFF", ink: "#0F172A", muted: "#5B6478", line: "#E5E9F2", dark: "#0F172A", darkSoft: "#1A2440", darkInk: "#EEF2FA" },
    style: { font: "modern", corners: "soft", buttons: "rounded", texture: "none", spacing: "regular" },
    hero: "overlap",
    badges: "band",
    heading: "rule",
    caps: false,
    designs: { offerings: "rows", steps: "cards", about: "split", highlights: "plain", gallery: "grid", testimonials: "cards", reviews: "cards", areas: "cards", faq: "accordion", cta: "panel", request: "card" },
    order: ["about", "offerings", "steps", "highlights", "gallery", "reviews", "testimonials", "areas", "faq", "cta", "contact", "request"],
  },
};

/** What each design is called in the builder. */
export const DESIGN_NAMES: Record<string, string> = {
  centered: "Centred",
  split: "Side by side",
  overlap: "Form over photo",
  photo: "Full photo",
  cards: "Cards",
  tiles: "Photo tiles",
  rows: "Big rows",
  tiers: "Price tiers",
  line: "Timeline",
  founder: "With founder",
  band: "Bold band",
  plain: "Plain",
  grid: "Grid",
  mosaic: "Mosaic",
  score: "With rating",
  chips: "Chips",
  accordion: "Accordion",
  panel: "Panel",
  card: "Form card",
};

export function isTemplate(t: string | null | undefined): t is SvcTemplate {
  return Boolean(t && t in TEMPLATES);
}
