import type { PublishedSite } from "@/lib/server/sites";

/** Aura's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so the shared pieces work; --au-* are its glow colours. */
const THEMES = {
  dark: { bg: "#05070D", tx: "#EEF3FF", mu: "#AAB3C7", card: "#0D1220", card2: "#161C2F", line: "rgba(255,255,255,.12)", phBg: "#0F1527", phDot: "rgba(255,255,255,.1)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#6EE7FF", btn: "#6EE7FF", btnt: "#05070D", g1: "#6EE7FF", g2: "#9B7BFF", g3: "#7CFFCB", blob1: "#1E6BFF", blob2: "#8B5CFF", blobOp: ".45" },
  light: { bg: "#F4F6FC", tx: "#0B1020", mu: "#52607C", card: "#FFFFFF", card2: "#EEF1FA", line: "rgba(11,16,32,.12)", phBg: "#E6EAF5", phDot: "rgba(11,16,32,.14)", shadow: "0 24px 60px rgba(30,50,120,.12)", act: "#1E6BFF", btn: "#1E6BFF", btnt: "#FFFFFF", g1: "#1E6BFF", g2: "#7C4DFF", g3: "#0E9F8B", blob1: "#8FB6FF", blob2: "#C3A6FF", blobOp: ".5" },
} as const;

export function auraVars(site: PublishedSite): Record<string, string> {
  const t = THEMES[site.mode] ?? THEMES.dark;
  const c = site.colors ?? {};
  const pick = (key: string, fallback: string) => (/^#[0-9A-Fa-f]{6}$/.test(c[key] ?? "") ? c[key] : fallback);
  const button = c.button && /^#[0-9A-Fa-f]{6}$/.test(c.button) ? c.button : null;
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
    "--an-btn": button ?? t.btn,
    "--an-btnt": pick("button_text", t.btnt),
    "--au-g1": button ?? pick("accent", t.g1),
    "--au-g2": button ?? t.g2,
    "--au-g3": t.g3,
    "--au-blob1": t.blob1,
    "--au-blob2": t.blob2,
    "--au-blob-op": t.blobOp,
  };
}
