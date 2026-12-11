import type { PublishedSite } from "@/lib/server/sites";

/** Salon's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work. Soft stone and charcoal with a muted teal. */
const THEMES = {
  light: { bg: "#F6F5F2", tx: "#23292B", mu: "#5C6669", card: "#FFFFFF", card2: "#EBEDE9", line: "rgba(35,41,43,.12)", phBg: "#E1E6E2", phDot: "rgba(35,41,43,.09)", shadow: "0 22px 50px rgba(35,41,43,.13)", act: "#3E6B68", btn: "#3E6B68", btnt: "#FFFFFF" },
  dark: { bg: "#121617", tx: "#EEF1EF", mu: "#9FADA9", card: "#1A2021", card2: "#242C2D", line: "rgba(255,255,255,.13)", phBg: "#202829", phDot: "rgba(255,255,255,.08)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#8DBDB8", btn: "#8DBDB8", btnt: "#121617" },
} as const;

export function salonVars(site: PublishedSite): Record<string, string> {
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
