import type { PublishedSite } from "@/lib/server/sites";
import { lensModeOf, lensVars, type LensMode } from "../lens/theme";

const BLUE = "#1F4BD8";

/** Haven's colours: Lens's white and near-black, with one blue for the things to press. The owner's choices go over them. */
export function havenVars(site: PublishedSite, mode: LensMode = lensModeOf(site)): Record<string, string> {
  const own = mode === lensModeOf(site) ? (site.colors ?? {}) : {};
  const hex = (key: string) => (/^#[0-9A-Fa-f]{6}$/.test(site.colors?.[key] ?? "") ? site.colors![key] : null);
  const accent = hex("accent") ?? BLUE;
  const vars = lensVars(site, mode);
  return {
    ...vars,
    // Lighter on a dark page, so blue words can still be read.
    "--an-act": mode === "dark" ? `color-mix(in srgb, ${accent} 45%, white)` : accent,
    "--an-btn": (/^#[0-9A-Fa-f]{6}$/.test(own.button ?? "") ? own.button : null) ?? accent,
    "--an-btnt": (/^#[0-9A-Fa-f]{6}$/.test(own.button_text ?? "") ? own.button_text : null) ?? "#FFFFFF",
  };
}
