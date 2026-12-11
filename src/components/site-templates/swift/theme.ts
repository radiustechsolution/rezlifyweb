import type { PublishedSite } from "@/lib/server/sites";

/** Swift's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work; --sw-* are Swift's own. Cool and calm: slate and deep green. */
const THEMES = {
  dark: { bg: "#111517", tx: "#EEF2F1", mu: "#9AA6A4", card: "#181D1F", card2: "#21282B", line: "rgba(255,255,255,.12)", phBg: "#1D2427", phDot: "rgba(255,255,255,.07)", shadow: "0 26px 70px rgba(0,0,0,.5)", act: "#6FBFB3", btn: "#2F7F75", btnt: "#FFFFFF", ink: "#1D2530", inkTx: "#F1F5F4", spark: "#8FD0C6" },
  light: { bg: "#F6F7F7", tx: "#1D2530", mu: "#66707A", card: "#FFFFFF", card2: "#EBEEEE", line: "rgba(29,37,48,.12)", phBg: "#E5E9E8", phDot: "rgba(29,37,48,.08)", shadow: "0 22px 50px rgba(29,37,48,.12)", act: "#1F6B63", btn: "#1F4D4A", btnt: "#FFFFFF", ink: "#1D2530", inkTx: "#F1F5F4", spark: "#8FD0C6" },
} as const;

export function swiftVars(site: PublishedSite): Record<string, string> {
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
    "--sw-ink": t.ink,
    "--sw-ink-tx": t.inkTx,
    "--sw-spark": t.spark,
    "--hm-ink": t.ink,
    "--hm-ink-tx": t.inkTx,
  };
}
