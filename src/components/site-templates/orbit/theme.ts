import type { PublishedSite } from "@/lib/server/sites";

/** Orbit's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work. */
const THEMES = {
  light: { bg: "#FFFFFF", tx: "#17231F", mu: "#5C6A66", card: "#FFFFFF", card2: "#F5F7F6", line: "rgba(23,35,31,.11)", phBg: "#E9EFEC", phDot: "rgba(23,35,31,.08)", shadow: "0 30px 70px rgba(23,35,31,.10)", act: "#0A7A55", btn: "#0A7A55", btnt: "#FFFFFF", deep: "#0B1210" },
  dark: { bg: "#0E1513", tx: "#EAF2EF", mu: "#9DB0AB", card: "#141D1A", card2: "#131C19", line: "rgba(255,255,255,.12)", phBg: "#1A2522", phDot: "rgba(255,255,255,.07)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#58D6A2", btn: "#58D6A2", btnt: "#0B1210", deep: "#070C0B" },
} as const;

export function orbitVars(site: PublishedSite): Record<string, string> {
  const t = THEMES[site.mode] ?? THEMES.light;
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
    "--or-deep": t.deep,
  };
}
