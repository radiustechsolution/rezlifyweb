import type { PublishedSite } from "@/lib/server/sites";

/** Studio's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work. */
const THEMES = {
  light: { bg: "#F7FAF9", tx: "#12201E", mu: "#566865", card: "#FFFFFF", card2: "#E4EFEC", line: "rgba(18,32,30,.12)", phBg: "#DCEAE6", phDot: "rgba(18,32,30,.10)", shadow: "0 22px 50px rgba(18,32,30,.14)", act: "#0F766E", btn: "#0F766E", btnt: "#FFFFFF" },
  dark: { bg: "#0C1514", tx: "#EAF4F2", mu: "#9DB4B0", card: "#142120", card2: "#1D302E", line: "rgba(255,255,255,.13)", phBg: "#1A2B29", phDot: "rgba(255,255,255,.08)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#4FD1C0", btn: "#4FD1C0", btnt: "#0C1514" },
} as const;

export function studioVars(site: PublishedSite): Record<string, string> {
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
