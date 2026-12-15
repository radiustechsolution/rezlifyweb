/** The author designs. They share one renderer and differ in their first screen, their order and their tones. */
export const FOLIO_KEYS = ["folio", "quire", "opus", "vellum"];

export const isFolio = (key: string | null | undefined): boolean => !!key && FOLIO_KEYS.includes(key);
