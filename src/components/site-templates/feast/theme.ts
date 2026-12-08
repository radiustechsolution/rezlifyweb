import type { PublishedSite } from "@/lib/server/sites";

/** Feast's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work. */
const THEMES = {
  dark: { bg: "#17110D", tx: "#F8EFE4", mu: "#BBA995", card: "#241B15", card2: "#33271E", line: "rgba(255,255,255,.13)", phBg: "#2B2019", phDot: "rgba(255,255,255,.08)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#E0A458", btn: "#E0A458", btnt: "#17110D" },
  light: { bg: "#FBF6EE", tx: "#2A1B12", mu: "#7A6656", card: "#FFFFFF", card2: "#F3E7D6", line: "rgba(42,27,18,.13)", phBg: "#F0E3D0", phDot: "rgba(42,27,18,.10)", shadow: "0 22px 50px rgba(42,27,18,.15)", act: "#A8481C", btn: "#A8481C", btnt: "#FFFFFF" },
} as const;

export function feastVars(site: PublishedSite): Record<string, string> {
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
