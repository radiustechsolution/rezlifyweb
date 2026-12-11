import type { PublishedSite } from "@/lib/server/sites";

/** Market's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work; --mk-* are Market's own. Warm off-white with a calm, deep green. */
const THEMES = {
  dark: { bg: "#131A15", tx: "#EEF3EE", mu: "#A3B1A7", card: "#1B241E", card2: "#232E27", line: "rgba(255,255,255,.12)", phBg: "#222C25", phDot: "rgba(255,255,255,.07)", shadow: "0 26px 70px rgba(0,0,0,.5)", act: "#8CC5A1", btn: "#2F6B4A", btnt: "#FFFFFF", ink: "#16221A", inkTx: "#EEF3EE", spark: "#BFD8C6", tint: "#1D2820" },
  light: { bg: "#FBFAF6", tx: "#1D2B22", mu: "#5F6B63", card: "#FFFFFF", card2: "#F1EFE5", line: "rgba(29,43,34,.12)", phBg: "#E7ECDE", phDot: "rgba(29,43,34,.08)", shadow: "0 22px 50px rgba(29,43,34,.12)", act: "#2F6B4A", btn: "#2F6B4A", btnt: "#FFFFFF", ink: "#1D2B22", inkTx: "#EEF3EE", spark: "#BFD8C6", tint: "#F1EFE5" },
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
    "--an-btn": pick("button", t.btn),
    "--an-btnt": pick("button_text", t.btnt),
    "--mk-ink": t.ink,
    "--mk-ink-tx": t.inkTx,
    "--mk-spark": t.spark,
    "--mk-tint": t.tint,
    "--hm-ink": t.ink,
    "--hm-ink-tx": t.inkTx,
  };
}
