import type { PublishedSite } from "@/lib/server/sites";

/** Volt's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so the shared pieces work. */
const THEMES = {
  dark: { bg: "#0B0C0E", tx: "#F3F4F1", mu: "#B4B9C0", card: "#15171B", card2: "#24272C", line: "#24272C", phBg: "#1C1F24", phDot: "rgba(255,255,255,.09)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#CCFF4D", btn: "#CCFF4D", btnt: "#0B0C0E" },
  light: { bg: "#F3F4F1", tx: "#0B0C0E", mu: "#4A4F56", card: "#FFFFFF", card2: "#E6E9E0", line: "#E1E4DA", phBg: "#E7EADF", phDot: "rgba(11,12,14,.12)", shadow: "0 24px 60px rgba(11,12,14,.14)", act: "#4C7A00", btn: "#CCFF4D", btnt: "#0B0C0E" },
} as const;

export function voltVars(site: PublishedSite): Record<string, string> {
  const t = THEMES[site.mode] ?? THEMES.dark;
  const c = site.colors ?? {};
  const pick = (key: string, fallback: string) => (/^#[0-9A-Fa-f]{6}$/.test(c[key] ?? "") ? c[key] : fallback);
  return {
    "--an-bg": pick("background", t.bg),
    "--an-tx": pick("text", t.tx),
    "--an-mu": t.mu,
    "--an-card": t.card,
    "--an-card2": t.card2,
    "--an-line": t.line,
    "--an-ph-bg": t.phBg,
    "--an-ph-dot": t.phDot,
    "--an-shadow": t.shadow,
    "--an-act": pick("accent", t.act),
    "--an-btn": pick("button", pick("accent", t.btn)),
    "--an-btnt": pick("button_text", t.btnt),
  };
}
