import localFont from "next/font/local";

/**
 * An elegant serif for the Boutique store look (DM Serif Display, kept in the project so builds
 * never reach out to Google Fonts. Licence: SIL Open Font License, app/fonts/DMSerifDisplay-OFL.txt).
 * Used by the webpages themselves and by the builder's preview.
 */
export const storeSerif = localFont({
  src: [
    { path: "../app/fonts/dm-serif-display-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../app/fonts/dm-serif-display-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-store-serif",
  display: "swap",
});
