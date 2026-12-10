import type { PublishedSite } from "@/lib/server/sites";

/** Corner's colours for light or dark, with the owner's choices over them. Named like Anchor's so the shared basket works. */
const THEMES = {
  light: { bg: "#FFFFFF", tx: "#0F172A", mu: "#475569", card: "#FFFFFF", card2: "#E8F0FF", line: "#0F172A", phBg: "#E8EEF7", phDot: "rgba(15,23,42,.10)", shadow: "6px 6px 0 #0F172A", act: "#2563EB", btn: "#2563EB", btnt: "#FFFFFF", pop: "#93C5FD" },
  dark: { bg: "#0B1020", tx: "#F1F5F9", mu: "#A8B3C7", card: "#131A2E", card2: "#1B2440", line: "#F1F5F9", phBg: "#1B2440", phDot: "rgba(241,245,249,.08)", shadow: "6px 6px 0 #F1F5F9", act: "#60A5FA", btn: "#3B82F6", btnt: "#FFFFFF", pop: "#2563EB" },
} as const;

export function cornerVars(site: PublishedSite): Record<string, string> {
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
    "--cn-pop": t.pop,
  };
}
