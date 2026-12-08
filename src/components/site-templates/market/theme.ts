import type { PublishedSite } from "@/lib/server/sites";

/** Market's colours for light or dark, with the owner's choices over them. Named like Anchor's so the shared basket works. */
const THEMES = {
  light: { bg: "#FBF8F3", tx: "#201A14", mu: "#6E655A", card: "#FFFFFF", card2: "#F1E8DA", line: "rgba(32,26,20,.12)", phBg: "#EFE6D8", phDot: "rgba(32,26,20,.10)", shadow: "0 22px 50px rgba(32,26,20,.14)", act: "#B8431F", btn: "#B8431F", btnt: "#FFFFFF" },
  dark: { bg: "#15110E", tx: "#F6EFE6", mu: "#B3A798", card: "#201B17", card2: "#2B241E", line: "rgba(255,255,255,.13)", phBg: "#261F1A", phDot: "rgba(255,255,255,.08)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#F08A5D", btn: "#F08A5D", btnt: "#15110E" },
} as const;

export function marketVars(site: PublishedSite): Record<string, string> {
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
  };
}
