import type { CSSProperties } from "react";
import type { PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { linkFor, shopLink, text } from "../anchor/helpers";
import { Icon, isIconKey } from "./icons";

/**
 * Every button an owner can set up: its words, where it goes (a page, a product, a category, the shop, Rezlify chat,
 * WhatsApp, a phone call, an email or a web address), an optional icon before the words, and how it looks.
 * A button's settings live in the section's content under its label key: "primaryLabel" goes with "primaryLink",
 * "primaryIcon" and "primaryStyle". A row's "label" goes with "link", "btnIcon" and "btnStyle".
 */
export type ButtonLook = "filled" | "outline" | "plain";
export const BUTTON_LOOKS: { key: ButtonLook; label: string }[] = [
  { key: "filled", label: "Filled" },
  { key: "outline", label: "Outlined" },
  { key: "plain", label: "Plain words" },
];

/** The names of a button's other settings, from the name of its words. */
export function buttonKeys(labelKey: string): { label: string; link: string; icon: string; style: string } {
  if (labelKey === "label") return { label: "label", link: "link", icon: "btnIcon", style: "btnStyle" };
  const base = labelKey.replace(/Label$/, "");
  return { label: labelKey, link: `${base}Link`, icon: `${base}Icon`, style: `${base}Style` };
}

const isLook = (v: unknown): v is ButtonLook => v === "filled" || v === "outline" || v === "plain";

/**
 * One button, in the shape the design gives it. The design passes its own sizing and colours; the owner's choices of
 * words, destination, icon and look are read from the content. A web address opens in a new tab.
 */
export function SiteButton({ site, c, labelKey, fallbackLabel, fallbackHref, defaultLook = "filled", className, filled, outline, arrow = true }: {
  site: PublishedSite;
  c: Record<string, unknown>;
  labelKey: string;
  fallbackLabel: string;
  /** Where it goes when the owner has not chosen anywhere. */
  fallbackHref: string;
  defaultLook?: ButtonLook;
  /** Size, shape and weight. The look adds its own border and colours. */
  className?: string;
  /** The design's colours for a filled button. */
  filled?: CSSProperties;
  /** The design's colours for an outlined button. */
  outline?: CSSProperties;
  /** Whether to end with an arrow when there is no icon. */
  arrow?: boolean;
}) {
  const keys = buttonKeys(labelKey);
  const look = isLook(c[keys.style]) ? (c[keys.style] as ButtonLook) : defaultLook;
  const link = typeof c[keys.link] === "string" ? (c[keys.link] as string).trim() : "";
  const href = link ? linkFor(site, link) : fallbackHref;
  const external = /^https?:\/\//i.test(href);
  const icon = c[keys.icon];

  const style: CSSProperties =
    look === "filled" ? (filled ?? { background: "var(--an-btn)", color: "var(--an-btnt)" })
    : look === "outline" ? (outline ?? { borderColor: "currentColor" })
    : { background: "transparent", textDecoration: "underline", textUnderlineOffset: 5 };

  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn("an-btn inline-flex items-center gap-2 no-underline", className, look === "outline" && "border-[1.5px]", look === "plain" && "px-1")}
      style={style}
      data-look={look}
    >
      {isIconKey(icon) && <Icon name={icon} size={18} />}
      {text(c, labelKey, fallbackLabel)}
      {arrow && !isIconKey(icon) && look !== "plain" ? " →" : null}
    </a>
  );
}

/** Whether the owner gave the button that goes under a list of products. */
export const hasSeeAll = (c: Record<string, unknown>): boolean => typeof c.seeAllLabel === "string" && c.seeAllLabel.trim() !== "";

/** The button under a list of products, like "See all products". It only shows when the owner has given it words. */
export function SeeAll({ site, c }: { site: PublishedSite; c: Record<string, unknown> }) {
  if (!hasSeeAll(c)) return null;
  return (
    <div className="mt-8 text-center">
      <SiteButton site={site} c={c} labelKey="seeAllLabel" fallbackLabel="" fallbackHref={shopLink(site)} defaultLook="outline" arrow={false} className="min-h-12 rounded-full px-8 text-[15px] font-bold" outline={{ borderColor: "currentColor" }} />
    </div>
  );
}
