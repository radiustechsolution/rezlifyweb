import type { PublishedSite } from "@/lib/server/sites";

/** Muse's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work. */
const THEMES = {
  light: { bg: "#FBF8F6", tx: "#1F1719", mu: "#76686B", card: "#FFFFFF", card2: "#F4E9EC", line: "rgba(31,23,25,.12)", phBg: "#F1E4E8", phDot: "rgba(31,23,25,.09)", shadow: "0 22px 50px rgba(31,23,25,.14)", act: "#B4436C", btn: "#1F1719", btnt: "#FFFFFF" },
  dark: { bg: "#140F11", tx: "#F8EEF1", mu: "#B8A5AB", card: "#211A1D", card2: "#30262A", line: "rgba(255,255,255,.13)", phBg: "#2A2024", phDot: "rgba(255,255,255,.08)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#EE8FB0", btn: "#EE8FB0", btnt: "#140F11" },
} as const;

export function museVars(site: PublishedSite): Record<string, string> {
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
