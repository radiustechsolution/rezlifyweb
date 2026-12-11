import type { PublishedSite } from "@/lib/server/sites";

/** Bakery's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work; --bk-* are Bakery's own. Soft cream and a muted plum. */
const THEMES = {
  dark: { bg: "#1A1418", tx: "#F5EEF1", mu: "#B3A4AB", card: "#231B20", card2: "#2D2329", line: "rgba(255,255,255,.12)", phBg: "#2A2127", phDot: "rgba(255,255,255,.07)", shadow: "0 26px 70px rgba(0,0,0,.5)", act: "#D79BB4", btn: "#8A4A68", btnt: "#FFFFFF", ink: "#2B1E26", inkTx: "#F5EEF1", spark: "#E6BFD0", tint: "#2A2027" },
  light: { bg: "#FBF7F3", tx: "#2B2326", mu: "#7A6C66", card: "#FFFFFF", card2: "#F3ECE6", line: "rgba(43,35,38,.12)", phBg: "#EFE6DF", phDot: "rgba(43,35,38,.08)", shadow: "0 22px 50px rgba(43,35,38,.12)", act: "#6E3550", btn: "#5B2F45", btnt: "#FFFFFF", ink: "#2B1E26", inkTx: "#F5EEF1", spark: "#E6BFD0", tint: "#F4E9EE" },
} as const;

export function bakeryVars(site: PublishedSite): Record<string, string> {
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
    "--bk-ink": t.ink,
    "--bk-ink-tx": t.inkTx,
    "--bk-spark": t.spark,
    "--bk-tint": t.tint,
    "--hm-ink": t.ink,
    "--hm-ink-tx": t.inkTx,
  };
}
