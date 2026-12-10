import type { PublishedSite } from "@/lib/server/sites";

/** Boutique's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so the shared basket works. */
const THEMES = {
  light: { bg: "#F6F2EB", tx: "#15110E", mu: "#6F665C", card: "#FFFFFF", card2: "#ECE5D8", line: "rgba(21,17,14,.18)", phBg: "#E6DECF", phDot: "rgba(21,17,14,.10)", shadow: "0 22px 50px rgba(21,17,14,.14)", act: "#15110E", btn: "#15110E", btnt: "#F6F2EB" },
  dark: { bg: "#0F0D0B", tx: "#F3EDE3", mu: "#A89F92", card: "#1A1714", card2: "#262220", line: "rgba(243,237,227,.2)", phBg: "#201C19", phDot: "rgba(243,237,227,.08)", shadow: "0 26px 70px rgba(0,0,0,.6)", act: "#D9B779", btn: "#D9B779", btnt: "#0F0D0B" },
} as const;

export function boutiqueVars(site: PublishedSite): Record<string, string> {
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
