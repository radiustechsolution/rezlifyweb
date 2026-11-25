/**
 * Style choices every template understands: a font pair, corners, buttons, a background texture
 * and spacing. "auto" keeps the template's own. They become CSS variables and classes on the
 * page's root, so the same template can look quite different from one business to the next.
 *
 * Also the quick action button (WhatsApp by default): its label, colour and where it leads.
 */

export type FontPair = "auto" | "modern" | "geometric" | "friendly" | "bold" | "tech" | "editorial" | "elegant" | "classic";
export type Corners = "auto" | "sharp" | "soft" | "round";
export type Buttons = "auto" | "pill" | "rounded" | "square" | "outline";
export type Texture = "auto" | "none" | "grid" | "dots" | "lines" | "grain";
export type Spacing = "auto" | "compact" | "regular" | "airy";

export type SiteStyle = { font: FontPair; corners: Corners; buttons: Buttons; texture: Texture; spacing: Spacing };

export const STYLE_AUTO: SiteStyle = { font: "auto", corners: "auto", buttons: "auto", texture: "auto", spacing: "auto" };

/* ---------------------------------- fonts ---------------------------------- */

type Pair = { title: string; text: string; head: string; body: string; headWeight: number; google: string[] };

/** Google Fonts, loaded only for the pair in use. */
export const FONT_PAIRS: Record<Exclude<FontPair, "auto">, Pair> = {
  modern: { title: "Modern", text: "Clean and neutral", head: "Inter", body: "Inter", headWeight: 700, google: ["Inter:wght@400;500;600;700;800"] },
  geometric: { title: "Geometric", text: "Crisp and confident", head: "Plus Jakarta Sans", body: "Plus Jakarta Sans", headWeight: 800, google: ["Plus+Jakarta+Sans:wght@400;500;600;700;800"] },
  friendly: { title: "Friendly", text: "Soft and rounded", head: "Nunito", body: "Nunito", headWeight: 800, google: ["Nunito:wght@400;600;700;800"] },
  bold: { title: "Bold", text: "Strong and loud", head: "Archivo", body: "Inter", headWeight: 900, google: ["Archivo:wght@700;800;900", "Inter:wght@400;500;600"] },
  tech: { title: "Tech", text: "Sharp and modern", head: "Space Grotesk", body: "Inter", headWeight: 700, google: ["Space+Grotesk:wght@500;600;700", "Inter:wght@400;500;600"] },
  editorial: { title: "Editorial", text: "Warm serif headings", head: "Fraunces", body: "Inter", headWeight: 600, google: ["Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700", "Inter:wght@400;500;600"] },
  elegant: { title: "Elegant", text: "Refined and premium", head: "Playfair Display", body: "Lato", headWeight: 700, google: ["Playfair+Display:wght@500;600;700", "Lato:wght@400;700"] },
  classic: { title: "Classic", text: "Trusted and steady", head: "Lora", body: "Source Sans 3", headWeight: 600, google: ["Lora:wght@500;600;700", "Source+Sans+3:wght@400;600;700"] },
};

/** The stylesheet link for a pair (null for "auto"). */
export function fontsHref(font: FontPair): string | null {
  if (font === "auto") return null;
  const families = FONT_PAIRS[font].google.map((f) => `family=${f}`).join("&");
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

/* ------------------------------- the rest ------------------------------- */

export const CORNERS: Record<Exclude<Corners, "auto">, { title: string; sm: string; md: string; lg: string }> = {
  sharp: { title: "Sharp", sm: "2px", md: "2px", lg: "4px" },
  soft: { title: "Soft", sm: "8px", md: "12px", lg: "16px" },
  round: { title: "Round", sm: "16px", md: "24px", lg: "32px" },
};

export const BUTTONS: Record<Exclude<Buttons, "auto">, { title: string; radius: string }> = {
  pill: { title: "Pill", radius: "999px" },
  rounded: { title: "Rounded", radius: "10px" },
  square: { title: "Square", radius: "2px" },
  outline: { title: "Outline", radius: "999px" },
};

export const TEXTURES: Record<Exclude<Texture, "auto">, { title: string }> = {
  none: { title: "None" },
  grid: { title: "Grid" },
  dots: { title: "Dots" },
  lines: { title: "Lines" },
  grain: { title: "Grain" },
};

/** Room above and below each section, on a wide screen (phones get two thirds). */
export const SPACINGS: Record<Exclude<Spacing, "auto">, { title: string; section: string }> = {
  compact: { title: "Compact", section: "4rem" },
  regular: { title: "Regular", section: "6rem" },
  airy: { title: "Airy", section: "8rem" },
};

/** The page's style, with anything missing treated as "auto". */
export function styleOf(theme: Partial<SiteStyle> | undefined | null): SiteStyle {
  return { ...STYLE_AUTO, ...Object.fromEntries(Object.entries(theme ?? {}).filter(([k]) => k in STYLE_AUTO)) } as SiteStyle;
}

/**
 * CSS variables for the choices that aren't "auto". Templates read:
 *   --rz-r-sm / --rz-r-md / --rz-r-lg   corners (small, cards, big panels)
 *   --rz-r-btn                           buttons
 *   --rz-sec                             section spacing
 *   --rz-font-head / --rz-font-body      fonts
 */
export function styleVars(s: SiteStyle): React.CSSProperties {
  const v: Record<string, string> = {};
  if (s.corners !== "auto") {
    const c = CORNERS[s.corners];
    Object.assign(v, { "--rz-r-sm": c.sm, "--rz-r-md": c.md, "--rz-r-lg": c.lg });
  }
  if (s.buttons !== "auto") v["--rz-r-btn"] = BUTTONS[s.buttons].radius;
  if (s.spacing !== "auto") v["--rz-sec"] = SPACINGS[s.spacing].section;
  if (s.font !== "auto") {
    const f = FONT_PAIRS[s.font];
    v["--rz-font-head"] = `"${f.head}", system-ui, sans-serif`;
    v["--rz-font-body"] = `"${f.body}", system-ui, sans-serif`;
    v["--rz-head-weight"] = String(f.headWeight);
  }
  return v as React.CSSProperties;
}

/** Classes for the choices CSS variables can't do alone (see globals.css, "Site style"). */
export function styleClass(s: SiteStyle): string {
  return [s.font !== "auto" && "rz-font", s.buttons === "outline" && "rz-btn-outline", s.texture !== "auto" && s.texture !== "none" && `rz-tex-${s.texture}`]
    .filter(Boolean)
    .join(" ");
}

/* ------------------------------ quick action ------------------------------ */

export type QuickActionKind = "whatsapp" | "call" | "sms" | "instagram" | "telegram" | "email" | "link";

export type QuickAction = { on: boolean; action: QuickActionKind; label: string | null; color: string | null; value: string | null };

export const QUICK_ACTIONS: Record<QuickActionKind, { title: string; label: string; color: string; placeholder: string; needsValue: boolean; hint: string }> = {
  whatsapp: { title: "WhatsApp", label: "Chat on WhatsApp", color: "#25D366", placeholder: "0803 123 4567", needsValue: false, hint: "Leave empty to use your WhatsApp number from Contact." },
  call: { title: "Call", label: "Call us", color: "#0F172A", placeholder: "0803 123 4567", needsValue: false, hint: "Leave empty to use your phone number from Contact." },
  sms: { title: "SMS", label: "Text us", color: "#2563EB", placeholder: "0803 123 4567", needsValue: false, hint: "Leave empty to use your phone number from Contact." },
  instagram: { title: "Instagram", label: "DM us on Instagram", color: "#E1306C", placeholder: "@yourbusiness", needsValue: true, hint: "Your Instagram username." },
  telegram: { title: "Telegram", label: "Message on Telegram", color: "#229ED9", placeholder: "@yourbusiness", needsValue: true, hint: "Your Telegram username." },
  email: { title: "Email", label: "Email us", color: "#0F172A", placeholder: "hello@yourbusiness.com", needsValue: false, hint: "Leave empty to use your email from Contact." },
  link: { title: "Any link", label: "Learn more", color: "#0F172A", placeholder: "https://…", needsValue: true, hint: "A full link starting with https://" },
};

export const QUICK_ACTION_OFF: QuickAction = { on: false, action: "whatsapp", label: null, color: null, value: null };

type Contact = { whatsapp: string | null; phone: string | null; email: string | null };

function intl(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return d.startsWith("0") ? `234${d.slice(1)}` : d;
}

/** Where the button goes, what it says and its colour; null when it's off or leads nowhere. */
export function quickLink(qa: QuickAction | undefined | null, contact: Contact): { href: string; label: string; color: string; icon: QuickActionKind; external: boolean } | null {
  if (!qa?.on) return null;
  const spec = QUICK_ACTIONS[qa.action];
  const v = qa.value?.trim() || null;
  let href: string | null = null;
  switch (qa.action) {
    case "whatsapp": {
      const n = v ?? contact.whatsapp;
      href = n ? `https://wa.me/${intl(n)}` : null;
      break;
    }
    case "call": {
      const n = v ?? contact.phone ?? contact.whatsapp;
      href = n ? `tel:${n.replace(/\s/g, "")}` : null;
      break;
    }
    case "sms": {
      const n = v ?? contact.phone ?? contact.whatsapp;
      href = n ? `sms:${n.replace(/\s/g, "")}` : null;
      break;
    }
    case "instagram":
      // Straight into their DMs (the API keeps the profile link).
      href = v ? `https://ig.me/m/${v.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, "")}` : null;
      break;
    case "telegram":
      href = v ? `https://t.me/${v.replace(/^@/, "")}` : null;
      break;
    case "email": {
      const e = v ?? contact.email;
      href = e ? `mailto:${e}` : null;
      break;
    }
    case "link":
      href = v && v.startsWith("https://") ? v : null;
      break;
  }
  if (!href) return null;
  return { href, label: qa.label?.trim() || spec.label, color: qa.color ?? spec.color, icon: qa.action, external: href.startsWith("http") };
}

/** Readable text on the button's colour. */
export function inkOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#FFFFFF";
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? "#0B0B0C" : "#FFFFFF";
}
