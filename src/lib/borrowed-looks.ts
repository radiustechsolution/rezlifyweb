/**
 * Looks that one design made first and the others now have too. Each entry says which designs get it here; the
 * design it came from already has it. Not a "use client" file: the server draws from it and the editor lists from it.
 */

type Borrowed = { key: string; label: string; to: string[] };

export const BORROWED: Record<string, Borrowed[]> = {
  hero: [
    { key: "camera", label: "Through a camera: viewfinder and shutter button", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon"] },
    { key: "justme", label: "Just you: one picture with your name on it", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon"] },
    { key: "onephoto", label: "Words beside one photo", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon"] },
    { key: "over", label: "Words in the middle of one big photo", to: ["feast", "muse", "salon", "lens"] },
    { key: "slides", label: "Sliding photos with the words over them", to: ["feast", "muse", "salon", "lens"] },
    { key: "strip", label: "Big words with a row of photos below", to: ["feast", "muse", "salon", "lens"] },
  ],
  about: [
    { key: "mission", label: "A centred card", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "photoquote", label: "Words over a photo", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  services: [
    { key: "titled", label: "Photo cards with big titles", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "showcase", label: "Two pictures, one set lower", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "trust", label: "A strip of short promises", to: ["hearth", "cornerstone", "lumen", "beacon", "orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "offer", label: "Cards of what you offer", to: ["orbit"] },
  ],
  products: [
    { key: "shop", label: "With tabs, search and price filter", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "feast", "muse", "salon"] },
    { key: "rows", label: "Rows with pictures", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "bakery", "market", "glow", "salon"] },
    { key: "grid", label: "Cards in a grid", to: ["swift"] },
  ],
  gallery: [
    { key: "grid", label: "Even grid", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "lens"] },
    { key: "mosaic", label: "First photo big", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "lens"] },
    { key: "lookbook", label: "Magazine lookbook", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "lens"] },
    { key: "cluster", label: "One tall photo and four small ones", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  reviews: [
    { key: "quote", label: "One big quote with arrows", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "wall", label: "A wall of cards", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "spotlight", label: "One big review, others smaller", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "lens"] },
  ],
  team: [
    { key: "split", label: "A big photo beside the words", to: ["hearth", "cornerstone", "shelf", "orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "list", label: "Compact list", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "feast", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "lens"] },
    { key: "beside", label: "Photo beside the words, one per row", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "grid", label: "Cards side by side", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "lens"] },
  ],
  pricing: [
    { key: "cards", label: "Cards with big prices", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "feast", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow"] },
  ],
  stats: [
    { key: "big", label: "Big numbers", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "lens"] },
  ],
  steps: [
    { key: "compact", label: "Small cards, two or three across", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "row", label: "A row that slides sideways", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  faq: [
    { key: "stacked", label: "Questions under a centred title", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "lens"] },
    { key: "beliefs", label: "Numbered rows", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "carousel", label: "Cards that slide sideways", to: ["hearth", "shelf", "orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  menu: [
    { key: "cards", label: "Cards with photos", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  events: [
    { key: "list", label: "Stacked cards with a photo", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "rows", label: "Date rows, no photos", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "slide", label: "A row that slides sideways", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  cta: [
    { key: "banner", label: "Banner card", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "split", label: "Words beside a photo", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "photo", label: "Words over a big photo", to: ["feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "strip", label: "A slim bar with a button", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  text: [
    { key: "statement", label: "Big words that fill in as you scroll", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "lead", label: "Large paragraphs in the middle", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "plain", label: "Plain words", to: ["orbit"] },
  ],
  categories: [
    { key: "round", label: "Round pictures in a row", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "feast", "muse", "home", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon"] },
    { key: "tall", label: "Tall picture cards", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "feast", "muse", "home", "tech", "mall", "salon"] },
  ],
  books: [
    { key: "shelf", label: "A shelf of covers", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "featured", label: "One large book and the rest below", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "list", label: "A list with the story of each book", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "grid", label: "Best sellers in a grid, with prices", to: ["hearth", "cornerstone", "lumen", "beacon", "lens"] },
  ],
  sermons: [
    { key: "featured", label: "One large message and the rest below", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "list", label: "A list with Watch and Listen", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "player", label: "A player with a playlist", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  ministries: [
    { key: "tabs", label: "Tabs with one big photo", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "quad", label: "Two across, words over photos", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "rows", label: "A simple list", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  albums: [
    { key: "strip", label: "A sliding strip", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "mosaic", label: "One big album and the rest around it", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "masonry", label: "Staggered, like a pinboard", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  social: [
    { key: "tiles", label: "Tiles in a grid", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "line", label: "One line of links", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  booking: [
    { key: "calendar", label: "Calendar: pick a date", to: ["hearth", "cornerstone", "lumen", "beacon", "shelf", "orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon"] },
    { key: "prayer", label: "Prayer request form", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
  signup: [
    { key: "split", label: "Words beside the form", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "bar", label: "A slim bar", to: ["orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
    { key: "band", label: "A coloured band", to: ["hearth", "cornerstone", "lumen", "beacon", "orbit", "feast", "muse", "home", "tech", "mall", "fashion", "hush", "swift", "bakery", "market", "glow", "salon", "lens"] },
  ],
};

/** Word boxes a borrowed look needs, shown in the editor even when the section was made without them. */
export function borrowedBoxes(template: string, type: string, variant: string): Record<string, string> {
  if (!borrows(template, type, variant) || type === "albums" || (type === "services" && variant === "offer") || (type === "products" && variant === "grid")) return {};
  const keys: Record<string, string[]> = {"hero": ["eyebrow", "headline", "intro"], "about": ["eyebrow", "title", "text"], "services": ["title", "intro"], "cta": ["title", "text"], "text": ["text"], "signup": ["title", "intro"], "booking": ["title", "intro", "buttonLabel", "thanks", "note"]};
  return Object.fromEntries((keys[type] ?? ["title"]).map((k) => [k, ""]));
}

export const borrows = (template: string | null | undefined, type: string, variant: string): boolean => BORROWED[type]?.some((b) => b.key === variant && b.to.includes(template ?? "")) ?? false;
