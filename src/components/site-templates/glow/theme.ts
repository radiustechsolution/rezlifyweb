import type { PublishedSite } from "@/lib/server/sites";

/** Glow's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work; --gl-* are Glow's own. Soft blush-white with a muted mauve. */
const THEMES = {
  dark: { bg: "#1A1519", tx: "#F3EDF0", mu: "#B3A5AC", card: "#241D22", card2: "#2E252B", line: "rgba(255,255,255,.12)", phBg: "#2B2228", phDot: "rgba(255,255,255,.07)", shadow: "0 26px 70px rgba(0,0,0,.5)", act: "#D6A6BE", btn: "#7B4B63", btnt: "#FFFFFF", ink: "#241A20", inkTx: "#F3EDF0", spark: "#E3C3D2", tint: "#2A2128" },
  light: { bg: "#FBF8F7", tx: "#2B2128", mu: "#6E6168", card: "#FFFFFF", card2: "#F4EDEE", line: "rgba(43,33,40,.12)", phBg: "#EDE2E5", phDot: "rgba(43,33,40,.08)", shadow: "0 22px 50px rgba(43,33,40,.12)", act: "#7B4B63", btn: "#7B4B63", btnt: "#FFFFFF", ink: "#2B2128", inkTx: "#F3EDF0", spark: "#E3C3D2", tint: "#F4EDEE" },
} as const;

export function glowVars(site: PublishedSite): Record<string, string> {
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
    "--gl-ink": t.ink,
    "--gl-ink-tx": t.inkTx,
    "--gl-spark": t.spark,
    "--gl-tint": t.tint,
    "--hm-ink": t.ink,
    "--hm-ink-tx": t.inkTx,
  };
}
