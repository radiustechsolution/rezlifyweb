import type { CSSProperties } from "react";
import type { PublishedSite } from "@/lib/server/sites";

type Rgb = [number, number, number];

function rgbOf(hex: string): Rgb | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** How bright a colour looks, 0 (black) to 1 (white). */
function brightness([r, g, b]: Rgb): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/**
 * What the owner chose for the footer, ready for a design to use. Nothing set means the design's own footer:
 * `style` is empty, every part shows, and the words are the site's own.
 *
 * With a colour chosen, the text is made dark or light to read on it, and the variables the designs already use
 * for text, muted text, lines and accents are set on the footer, so every design follows without its own colour work.
 */
export function footerOf(site: PublishedSite) {
  const f = site.footer ?? {};
  const off = f.show ?? {};
  const showTagline = off.tagline !== false;
  const showMenu = off.menu !== false;
  // A heading with nothing under it is left out. Some designs keep the column for other things: a photo grid, chat or a Contact us link.
  const { phone, whatsapp, email, address, hours } = site.contact;
  const callsOnly = ["studio", "muse", "salon", "feast"].includes(site.templateKey);
  const reachable = Boolean(callsOnly ? phone || email : phone || whatsapp || email || address || hours);
  const keepsContact = ["bakery", "fashion", "glow", "home", "hush", "mall", "market", "swift", "tech", "lumen", "beacon"].includes(site.templateKey);
  const showSocial = off.social !== false && (site.social.length > 0 || site.templateKey === "lumen");
  const showContact = off.contact !== false && (reachable || keepsContact);

  const rgb = f.bg ? rgbOf(f.bg) : null;
  let style: CSSProperties = {};
  let line: string | undefined;
  let ink = "#16181B";
  let paper = "#FFFFFF";
  if (f.bg && rgb) {
    const tx = brightness(rgb) > 0.4 ? "#16181B" : "#FFFFFF";
    ink = tx;
    paper = f.bg;
    line = `color-mix(in srgb, ${tx} 18%, ${f.bg})`;
    style = {
      background: f.bg,
      color: tx,
      borderColor: line,
      "--an-tx": tx,
      "--an-mu": `color-mix(in srgb, ${tx} 68%, ${f.bg})`,
      "--an-line": line,
      "--an-act": tx,
      "--an-btn": tx,
      "--an-card2": `color-mix(in srgb, ${tx} 7%, ${f.bg})`,
    } as CSSProperties;
  }

  /** Columns after the first one that are on show, so the grid closes up when some are hidden. */
  const cols = (n: number): CSSProperties => ({ "--fc": Math.max(1, n) }) as CSSProperties;

  return {
    style,
    /** The colour of lines drawn inside the footer, when a colour is chosen. */
    line,
    custom: Boolean(rgb),
    /** Text colour on the chosen background, and the background itself, for buttons a design draws in the footer. */
    ink,
    paper,
    showTagline,
    tagline: showTagline ? f.tagline || site.tagline || null : null,
    showMenu,
    showSocial,
    showContact,
    links: f.links ?? [],
    copyright: f.copyright || `© ${site.title}`,
    customCopyright: f.copyright || null,
    /** The small "Website by Rezlify" line: the owner's own words and link, or nothing when they turned it off. */
    credit: f.badge?.hide ? null : { text: f.badge?.text?.trim() || "Website by Rezlify", url: f.badge?.url?.trim() || "https://rezlify.com" },
    cols,
    /** For the usual three columns: pages, follow, contact. */
    grid: cols(Number(showMenu) + Number(showSocial) + Number(showContact)),
  };
}

/** The owner's own links (privacy, terms…) in a quiet row above the bottom bar. */
export function FooterLinks({ links, wrap = true }: { links: { label: string; url: string }[]; wrap?: boolean }) {
  return (
    <div className={`${wrap ? "an-wrap " : ""}flex flex-wrap gap-x-6 gap-y-2 text-[14px]`} style={{ paddingTop: 28, paddingBottom: 4 }}>
      {links.map((l) => (
        <a key={`${l.label}${l.url}`} href={l.url} target="_blank" rel="noopener noreferrer" className="no-underline">
          {l.label}
        </a>
      ))}
    </div>
  );
}
