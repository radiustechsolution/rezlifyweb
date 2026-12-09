import type { PublishedSite } from "@/lib/server/sites";

/** Haven's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so the shared pieces work. */
const THEMES = {
  dark: { bg: "#1E1612", tx: "#F5EBDD", mu: "#B8A58F", card: "#2A1F19", card2: "#3A2B22", line: "rgba(245,235,221,.16)", phBg: "#33261E", phDot: "rgba(245,235,221,.09)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#E0B060", btn: "#E0B060", btnt: "#1E1612" },
  light: { bg: "#FBF5EA", tx: "#2A1F17", mu: "#7A6A58", card: "#FFFCF6", card2: "#F1E6D3", line: "rgba(42,31,23,.16)", phBg: "#EADCC6", phDot: "rgba(42,31,23,.12)", shadow: "0 24px 60px rgba(42,31,23,.14)", act: "#8C2F39", btn: "#8C2F39", btnt: "#FFF8EC" },
} as const;

export function havenVars(site: PublishedSite): Record<string, string> {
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
    "--an-btn": pick("button", t.btn),
    "--an-btnt": pick("button_text", t.btnt),
  };
}
