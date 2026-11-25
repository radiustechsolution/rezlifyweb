"use client";

import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/sites/BrandLogo";
import { brandOf } from "@/lib/brand-mark";
import type { SiteSection, SocialKey } from "@/lib/sites";
import { cn } from "@/lib/utils";
import { btn, Icon, newTab, serif, useBiz, waLink } from "./kit";

/**
 * The frame around every page of a business website: the header (logo, links, Book), the menu on
 * phones, the bar pinned to the bottom of phones (WhatsApp and Book), and the footer.
 */

/** The header's links: one per kind of section that's on the page. */
const NAV: { label: string; keys: SiteSection[] }[] = [
  { label: "Services", keys: ["services", "offerings", "packages", "lawyer"] },
  { label: "Our work", keys: ["portfolio", "gallery"] },
  { label: "Products", keys: ["products"] },
  { label: "Reviews", keys: ["reviews", "testimonials"] },
  { label: "About", keys: ["about"] },
  { label: "FAQ", keys: ["faq"] },
  { label: "Contact", keys: ["contact"] },
];

/** Portfolios: work first. */
const PORTFOLIO_NAV: { label: string; keys: SiteSection[] }[] = [
  { label: "Work", keys: ["portfolio", "gallery"] },
  { label: "About", keys: ["about"] },
  { label: "Services", keys: ["services", "offerings", "packages", "lawyer"] },
  { label: "Kind words", keys: ["testimonials", "reviews"] },
  { label: "Contact", keys: ["contact"] },
];

export function useNav() {
  const { on, anchor, kind } = useBiz();
  return (kind === "portfolio" ? PORTFOLIO_NAV : NAV).flatMap((n) => {
    const key = n.keys.find((k) => on.includes(k));
    return key ? [{ label: n.label, href: anchor(key) }] : [];
  });
}

export function Header() {
  const { look, c, site, shop, accent, book, framed } = useBiz();
  const nav = useNav();
  const [open, setOpen] = useState(false);
  const shopName = shop?.name ?? site.shop.name;
  const dark = look === "bold";

  return (
    <>
      <header
        className={cn(
          "z-30 border-b border-[var(--bz-line)]",
          framed ? "relative" : "sticky top-0",
          dark ? "bg-[var(--bz-bg)]/85 backdrop-blur-xl" : look === "friendly" ? "bg-[var(--bz-bg)]/85 backdrop-blur-xl" : "bg-white/85 backdrop-blur-xl",
        )}
      >
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-5 @3xl:h-[72px] @3xl:px-8">
          <a href={nav.length ? "#top" : undefined} className="min-w-0">
            <BrandLogo
              brand={brandOf(c.brand, shopName)}
              shopName={shopName}
              shopPhoto={site.shop.logoUrl ?? shop?.profilePhotoUrl ?? null}
              accent={accent}
              size={36}
              letterFallback
              nameClass={cn("text-[var(--bz-ink)]", look === "bold" ? "text-[17px] font-black uppercase tracking-tight" : look === "friendly" ? cn(serif, "text-[22px]") : "text-[17px] font-bold tracking-tight")}
            />
          </a>
          <nav className="ml-auto hidden items-center gap-7 @5xl:flex">
            {nav.map((n) => (
              <a key={n.label} href={n.href} className={cn("text-sm font-medium text-[var(--bz-muted)] transition-colors hover:text-[var(--bz-ink)]", look === "bold" && "text-[12px] font-semibold uppercase tracking-[0.16em]")}>
                {n.label}
              </a>
            ))}
          </nav>
          <a href={book.href} {...newTab} className={cn(btn(look, "solid"), "ml-auto hidden @2xl:inline-flex @5xl:ml-2")}>
            <Icon name={book.icon} className="h-4 w-4" />
            {book.label}
          </a>
          <button type="button" onClick={() => setOpen(true)} aria-label="Menu" className="ml-auto flex h-10 w-10 items-center justify-center rounded-full text-[var(--bz-ink)] hover:bg-[var(--bz-soft)] @2xl:ml-0 @5xl:hidden">
            <Icon name="menu" className="h-6 w-6" />
          </button>
        </div>
      </header>
      <Menu open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function Menu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { look, book, whatsapp, c, framed } = useBiz();
  const nav = useNav();
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className={cn(framed ? "absolute" : "fixed", "inset-0 z-50")} role="dialog" aria-modal aria-label="Menu">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/45" />
      <div className="sp-in absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col bg-[var(--bz-bg)] p-6 text-[var(--bz-ink)]">
        <button type="button" onClick={onClose} aria-label="Close menu" className="ml-auto flex h-10 w-10 items-center justify-center rounded-full hover:bg-[var(--bz-soft)]">
          <Icon name="close" className="h-6 w-6" />
        </button>
        <nav className="mt-4 flex flex-col">
          {nav.map((n) => (
            <a key={n.label} href={n.href} onClick={onClose} className={cn("border-b border-[var(--bz-line)] py-4 text-xl", look === "bold" ? "font-black uppercase" : look === "friendly" ? serif : "font-semibold")}>
              {n.label}
            </a>
          ))}
        </nav>
        <div className="mt-auto space-y-3 pt-8">
          <a href={book.href} {...newTab} className={cn(btn(look, "solid", "lg"), "w-full")}>
            <Icon name={book.icon} className="h-5 w-5" />
            {book.label}
          </a>
          {whatsapp ? (
            <a href={waLink(whatsapp)} {...newTab} className={cn(btn(look, "ghost", "lg"), "w-full", look === "bold" && "border-[var(--bz-line)] text-[var(--bz-ink)]")}>
              <Icon name="whatsapp" className="h-5 w-5" />
              Chat on WhatsApp
            </a>
          ) : c.contact.phone ? (
            <a href={`tel:${c.contact.phone}`} className={cn(btn(look, "ghost", "lg"), "w-full", look === "bold" && "border-[var(--bz-line)] text-[var(--bz-ink)]")}>
              <Icon name="phone" className="h-5 w-5" />
              Call {c.contact.phone}
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Phones: WhatsApp and Book always one tap away. */
export function MobileBar() {
  const { look, book, whatsapp, c, framed } = useBiz();
  if (framed) return null;
  const second = whatsapp ? { href: waLink(whatsapp), icon: "whatsapp" as const, label: "WhatsApp" } : c.contact.phone ? { href: `tel:${c.contact.phone}`, icon: "phone" as const, label: "Call" } : null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--bz-line)] bg-[var(--bz-bg)]/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur-xl @2xl:hidden">
      <div className="flex gap-2.5">
        {second ? (
          <a href={second.href} {...newTab} className={cn(btn(look, "ghost"), "flex-1", look === "bold" && "border-[var(--bz-line)] text-[var(--bz-ink)]")}>
            <Icon name={second.icon} className="h-[18px] w-[18px]" />
            {second.label}
          </a>
        ) : null}
        <a href={book.href} {...newTab} className={cn(btn(look, "solid"), "flex-[1.4]")}>
          <Icon name={book.icon} className="h-[18px] w-[18px]" />
          {book.label}
        </a>
      </div>
    </div>
  );
}

const socialNames: Record<SocialKey, string> = { instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook", x: "X", youtube: "YouTube", linkedin: "LinkedIn" };

export function Socials({ className }: { className?: string }) {
  const { c } = useBiz();
  const list = (Object.entries(c.socials) as [SocialKey, string | null][]).filter(([, v]) => v);
  if (!list.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {list.map(([k, url]) => (
        <a key={k} href={url!} {...newTab} aria-label={socialNames[k]} className="flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-current/20 transition-colors hover:bg-current/10">
          <Icon name={k} className="h-[18px] w-[18px]" />
        </a>
      ))}
    </div>
  );
}

export function Footer() {
  const { look, c, name, shopUrl, site, place, whatsapp, framed } = useBiz();
  const nav = useNav();
  const item = "text-[15px] text-[var(--bz-footer-ink)]/80 hover:text-[var(--bz-footer-ink)]";
  const head = "text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--bz-footer-ink)]/55";
  return (
    <footer className={cn("bg-[var(--bz-footer)] text-[var(--bz-footer-ink)]", !framed && "pb-24 @2xl:pb-0")}>
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 @3xl:grid-cols-[1.4fr_1fr_1fr] @3xl:px-8">
        <div className="max-w-sm">
          <p className={cn(look === "bold" ? "text-3xl font-black uppercase tracking-tight" : look === "friendly" ? cn(serif, "text-4xl") : "text-2xl font-bold tracking-tight")}>{name}</p>
          {c.headline?.trim() ? <p className="mt-3 text-[var(--bz-footer-ink)]/75">{c.headline}</p> : null}
          {place ? <p className="mt-5 text-sm text-[var(--bz-footer-ink)]/60">{place}</p> : null}
          <Socials className="mt-6" />
        </div>
        {nav.length ? (
          <div>
            <p className={head}>Explore</p>
            <ul className="mt-4 space-y-2.5">
              {nav.map((n) => (
                <li key={n.label}>
                  <a href={n.href} className={item}>
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div>
          <p className={head}>Get in touch</p>
          <ul className="mt-4 space-y-2.5">
            {whatsapp ? (
              <li>
                <a href={waLink(whatsapp)} {...newTab} className={item}>
                  WhatsApp {whatsapp}
                </a>
              </li>
            ) : null}
            {c.contact.phone ? (
              <li>
                <a href={`tel:${c.contact.phone}`} className={item}>
                  Call {c.contact.phone}
                </a>
              </li>
            ) : null}
            {c.contact.email ? (
              <li>
                <a href={`mailto:${c.contact.email}`} className={cn(item, "break-all")}>
                  {c.contact.email}
                </a>
              </li>
            ) : null}
            <li>
              <a href={shopUrl} {...newTab} className={item}>
                Our page on Rezlify
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[var(--bz-footer-ink)]/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-[var(--bz-footer-ink)]/55 @2xl:flex-row @2xl:items-center @2xl:justify-between @3xl:px-8">
          <span>
            © {new Date().getFullYear()} {name}
          </span>
          <a href={shopUrl} {...newTab} className="inline-flex items-center gap-1.5 hover:text-[var(--bz-footer-ink)]">
            <Icon name="shield" className="h-3.5 w-3.5" />
            {site.shop.isVerified ? "Verified on Rezlify" : "On Rezlify"} · pay safely through Rezlify
          </a>
        </div>
      </div>
    </footer>
  );
}
