import type { PublishedSite } from "@/lib/server/sites";

/** Shiloh's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so the shared pieces work. */
const THEMES = {
  dark: { bg: "#1A1226", tx: "#F7F1FA", mu: "#B3A6C2", card: "#241A34", card2: "#34264A", line: "rgba(255,255,255,.14)", phBg: "#2C2040", phDot: "rgba(255,255,255,.09)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#FF9F7A", btn: "#FF9F7A", btnt: "#1A1226" },
  light: { bg: "#FFF6EE", tx: "#2B1B3D", mu: "#6E5F7C", card: "#FFFFFF", card2: "#F3E5D8", line: "rgba(43,27,61,.14)", phBg: "#F0E0D2", phDot: "rgba(43,27,61,.12)", shadow: "0 24px 60px rgba(43,27,61,.14)", act: "#D9532F", btn: "#FF9F7A", btnt: "#2B1B3D" },
} as const;

export function shilohVars(site: PublishedSite): Record<string, string> {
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
