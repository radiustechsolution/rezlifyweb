import type { PublishedSite } from "@/lib/server/sites";

/** Grace's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so the shared pieces work. */
const THEMES = {
  dark: { bg: "#0B1730", tx: "#F2F5FC", mu: "#A4B1CB", card: "#122347", card2: "#1B3263", line: "rgba(255,255,255,.15)", phBg: "#162A52", phDot: "rgba(255,255,255,.09)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#F2C14E", btn: "#F2C14E", btnt: "#0B1730" },
  light: { bg: "#F6F9FF", tx: "#0B1730", mu: "#53617F", card: "#FFFFFF", card2: "#E3EBFA", line: "rgba(11,23,48,.14)", phBg: "#DCE5F7", phDot: "rgba(11,23,48,.12)", shadow: "0 24px 60px rgba(11,23,48,.14)", act: "#1D4ED8", btn: "#F2C14E", btnt: "#0B1730" },
} as const;

export function graceVars(site: PublishedSite): Record<string, string> {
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
    "--an-btn": pick("button", t.btn),
    "--an-btnt": pick("button_text", t.btnt),
  };
}
