"use client";

import { createContext, useContext } from "react";
import { Icon, Img, serif } from "@/components/store/kit";
import { brandName, brandOf } from "@/lib/brand-mark";
import { accentVars, onDark, readable, tooDarkForDark } from "@/lib/color";
import type { ShopPage, ShopProfile } from "@/lib/server/shops";
import type { BusinessLook, PortfolioLook, SiteContent, SitePublic, SiteSection } from "@/lib/sites";
import { cn } from "@/lib/utils";
import type { QuickActionKind } from "@/lib/site-style";

export { Icon, Img, serif };

/**
 * Shared pieces of a business webpage (artisans and services) in its three looks:
 *   professional  clean and trust first (plumbers, electricians, cleaners, consultants)
 *   bold          dark, big photos, strong type (barbers, makeup, photographers, tailors)
 *   friendly      warm and soft, rounded (caterers, cake makers, tutors, coaches, laundry)
 * Portfolios (type "portfolio") use the same parts, work first, in their own three looks:
 *   studio     clean white, huge type, a big work grid (designers, developers, agencies)
 *   showcase   dark, the work fills the screen (photographers, videographers, artists)
 *   editorial  warm paper, serif, personal (writers, coaches, consultants)
 * Each portfolio look is drawn like its business cousin (studio ~ professional, showcase ~ bold,
 * editorial ~ friendly) with its own palette and a work-first top of the page.
 * Colours are CSS variables on the page's root (--bz-*), so one set of parts draws every look.
 */

export type Variant = BusinessLook | PortfolioLook;

/** How a look is drawn: portfolio looks share their business cousin's shapes. */
export function baseLook(v: Variant): BusinessLook {
  return v === "studio" ? "professional" : v === "showcase" ? "bold" : v === "editorial" ? "friendly" : v;
}

/* ---------------------------------- looks ---------------------------------- */

type Tokens = { bg: string; soft: string; card: string; ink: string; muted: string; line: string; footer: string; footerInk: string };

function tokens(look: Variant): Tokens {
  switch (look) {
    case "studio":
      return { bg: "#FFFFFF", soft: "#F5F5F4", card: "#FFFFFF", ink: "#0A0A0A", muted: "#6B6B6B", line: "#E7E5E4", footer: "#0A0A0A", footerInk: "#F2F2F2" };
    case "showcase":
      return { bg: "#050505", soft: "#0F0F10", card: "#121213", ink: "#F4F4F5", muted: "#9D9DA3", line: "#232326", footer: "#000000", footerInk: "#EDEDED" };
    case "editorial":
      return { bg: "#F6F1E9", soft: "#EFE7DA", card: "#FFFDF9", ink: "#1F1B16", muted: "#6F665B", line: "#E3D8C8", footer: "#1F1B16", footerInk: "#F3EBDF" };
    case "bold":
      return { bg: "#0B0B0C", soft: "#141416", card: "#161618", ink: "#F5F5F4", muted: "#A1A1A6", line: "#2A2A2E", footer: "#000000", footerInk: "#EDEDED" };
    case "friendly":
      return { bg: "#FFF9F2", soft: "#FFF1E2", card: "#FFFFFF", ink: "#2B2320", muted: "#7A6A61", line: "#F0E1D1", footer: "#2B2320", footerInk: "#FBEFE3" };
    default:
      return { bg: "#FFFFFF", soft: "#F4F6F9", card: "#FFFFFF", ink: "#0E1726", muted: "#5A6475", line: "#E4E8EE", footer: "#0E1726", footerInk: "#E8ECF2" };
  }
}

/** Each look's own corners, buttons and section spacing; the owner's style choices override them (--rz-*). */
const SHAPES: Record<BusinessLook, { sm: string; md: string; lg: string; btn: string; sec: string }> = {
  professional: { sm: "12px", md: "16px", lg: "24px", btn: "12px", sec: "6rem" },
  bold: { sm: "2px", md: "2px", lg: "6px", btn: "2px", sec: "6rem" },
  friendly: { sm: "16px", md: "28px", lg: "36px", btn: "999px", sec: "6rem" },
};

/** The page's colours: the look's own plus the business's colour, kept readable on it. */
export function lookStyle(variant: Variant, accent: string): React.CSSProperties {
  const t = tokens(variant);
  const dark = baseLook(variant) === "bold";
  const button = dark && tooDarkForDark(accent) ? onDark(accent) : accent;
  const sh = SHAPES[baseLook(variant)];
  return {
    ["--bz-r-sm" as string]: `var(--rz-r-sm, ${sh.sm})`,
    ["--bz-r-md" as string]: `var(--rz-r-md, ${sh.md})`,
    ["--bz-r-lg" as string]: `var(--rz-r-lg, ${sh.lg})`,
    ["--bz-r-btn" as string]: `var(--rz-r-btn, ${sh.btn})`,
    ["--bz-sec" as string]: `var(--rz-sec, ${sh.sec})`,
    ["--bz-bg" as string]: t.bg,
    ["--bz-soft" as string]: t.soft,
    ["--bz-card" as string]: t.card,
    ["--bz-ink" as string]: t.ink,
    ["--bz-muted" as string]: t.muted,
    ["--bz-line" as string]: t.line,
    ["--bz-footer" as string]: t.footer,
    ["--bz-footer-ink" as string]: t.footerInk,
    ["--bz-accent" as string]: button,
    ["--site-accent" as string]: button,
    // Photos that can't load fall back to this.
    ["--st-soft" as string]: t.soft,
    ...accentVars(button),
    ["--accent-ink" as string]: readable(button).ink,
    ...(dark ? { ["--accent-text" as string]: onDark(accent) } : {}),
  };
}

/** Corners and card styles for each look. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function radius(look: BusinessLook, size: "sm" | "md" | "lg" = "md"): string {
  return size === "sm" ? "rounded-[var(--bz-r-sm)]" : size === "lg" ? "rounded-[var(--bz-r-lg)]" : "rounded-[var(--bz-r-md)]";
}

export function cardClass(look: BusinessLook): string {
  if (look === "bold") return "rounded-[var(--bz-r-md)] border border-[var(--bz-line)] bg-[var(--bz-card)]";
  if (look === "friendly") return "rounded-[var(--bz-r-md)] bg-[var(--bz-card)] shadow-[0_10px_30px_-18px_rgb(80_50_20/0.35)]";
  return "rounded-[var(--bz-r-md)] border border-[var(--bz-line)] bg-[var(--bz-card)] shadow-[0_1px_2px_rgb(15_23_42/0.04)]";
}

export function btn(look: BusinessLook, kind: "solid" | "ghost" | "light", size: "md" | "lg" = "md"): string {
  const h = size === "lg" ? "h-[52px] px-7 text-[15px]" : "h-11 px-5 text-sm";
  const shape = cn("rounded-[var(--bz-r-btn)]", look === "bold" ? "uppercase tracking-[0.12em] text-[12px] font-bold" : "font-semibold");
  const color =
    kind === "solid"
      ? "bz-solid bg-[var(--bz-accent)] text-[var(--accent-ink)] hover:brightness-110"
      : kind === "light"
        ? "bg-white text-[#141414] hover:bg-white/90"
        : look === "bold"
          ? "border border-white/30 text-white hover:bg-white/10"
          : "border border-[var(--bz-line)] bg-[var(--bz-card)] text-[var(--bz-ink)] hover:border-[var(--bz-ink)]/30";
  return cn("inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap transition", h, shape, color);
}

/* --------------------------------- context --------------------------------- */

export type Action = { href: string; label: string; icon: "whatsapp" | "calendar" | "bag" | "phone" };

export type BizCtx = {
  /** How it's drawn (portfolio looks map to their business cousin). */
  look: BusinessLook;
  /** The look the owner picked. */
  variant: Variant;
  /** business: services first; portfolio: work first. */
  kind: "business" | "portfolio";
  c: SiteContent;
  site: Pick<SitePublic, "shop"> & { name?: string | null };
  page: ShopPage | null;
  shop: ShopProfile | null;
  /** What the top of the page says (their own wording, else the business name). */
  name: string;
  accent: string;
  rezlify: string;
  shopUrl: string;
  /** Booking on Rezlify (services), else their business page there. */
  book: Action;
  whatsapp: string | null;
  place: string;
  offersServices: boolean;
  rating: { average: number; count: number } | null;
  /** The sections that have something to show, in the owner's order. */
  on: SiteSection[];
  framed: boolean;
  compact: boolean;
  homeHref: string;
  workHref: string | null;
  /** The quick action button (WhatsApp by default), if it's on and leads somewhere. */
  quick: { href: string; label: string; color: string; ink: string; icon: QuickActionKind; external: boolean } | null;
  /** Templates: a link to one of the website's own pages ("services", "services/cleaning", "about"…). Null in the builder's preview. */
  pageHref: ((path: string) => string) | null;
  /** A link to a section of the home page (from another page of the site, it goes home first). */
  anchor: (key: string) => string;
};

export const Biz = createContext<BizCtx | null>(null);
export function useBiz(): BizCtx {
  const ctx = useContext(Biz);
  if (!ctx) throw new Error("useBiz outside a business page");
  return ctx;
}

export const newTab = { target: "_blank", rel: "noopener noreferrer" } as const;

/** "08031234567" → a WhatsApp link. */
export const QUICK_ICONS: Record<QuickActionKind, "whatsapp" | "phone" | "chat" | "instagram" | "telegram" | "mail" | "link"> = {
  whatsapp: "whatsapp",
  call: "phone",
  sms: "chat",
  instagram: "instagram",
  telegram: "telegram",
  email: "mail",
  link: "link",
};

/** The quick action button in the owner's colour (the same shape as the page's other buttons). */
export function QuickButton({ size = "md", className, full }: { size?: "md" | "lg"; className?: string; full?: boolean }) {
  const { look, quick } = useBiz();
  if (!quick) return null;
  return (
    <a
      href={quick.href}
      {...(quick.external ? newTab : {})}
      style={{ background: quick.color, color: quick.ink }}
      className={cn(btn(look, "light", size), "hover:brightness-105", full && "w-full", className)}
    >
      <Icon name={QUICK_ICONS[quick.icon]} className={size === "lg" ? "h-5 w-5" : "h-[18px] w-[18px]"} />
      {quick.label}
    </a>
  );
}

export function waLink(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const intl = digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

export const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;

export const MODES: Record<string, string> = { home: "Comes to you", walk_in: "Visit the workshop", drop_off: "Drop-off", online: "Works online" };

export function nameFor(c: SiteContent, shopName: string): string {
  return brandName(brandOf(c.brand, shopName), shopName);
}

/* ------------------------------- section title ------------------------------ */

export function Title({ kicker, title, intro, center = false, index, action }: { kicker: string; title: string; intro?: string | null; center?: boolean; index?: number; action?: React.ReactNode }) {
  const { look } = useBiz();
  const head =
    look === "bold" ? (
      <>
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--accent-text)]">
          {index !== undefined ? `${String(index + 1).padStart(2, "0")} / ` : ""}
          {kicker}
        </p>
        <h2 className="mt-3 text-[40px] font-black uppercase leading-[0.92] tracking-[-0.03em] text-[var(--bz-ink)] @3xl:text-[64px]">{title}</h2>
      </>
    ) : look === "friendly" ? (
      <>
        <p className="inline-flex rounded-full bg-[color-mix(in_srgb,var(--bz-accent)_14%,transparent)] px-3.5 py-1 text-[12px] font-semibold text-[var(--accent-text)]">{kicker}</p>
        <h2 className={cn(serif, "mt-3 text-[34px] leading-[1.08] text-[var(--bz-ink)] @3xl:text-[48px]")}>{title}</h2>
      </>
    ) : (
      <>
        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[var(--accent-text)]">{kicker}</p>
        <h2 className="mt-2 text-[30px] font-bold leading-tight tracking-[-0.025em] text-[var(--bz-ink)] @3xl:text-[40px]">{title}</h2>
      </>
    );
  return (
    <div className={cn("mb-9 flex flex-wrap items-end justify-between gap-4 @3xl:mb-12", center && "flex-col items-center text-center")}>
      <div className={cn("max-w-2xl", center && "mx-auto")}>
        {head}
        {intro ? <p className="mt-3 text-[16px] leading-relaxed text-[var(--bz-muted)]">{intro}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-[#F5A524]" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name="star" className={cn(className, i > Math.round(value) && "opacity-25")} fill />
      ))}
    </span>
  );
}
