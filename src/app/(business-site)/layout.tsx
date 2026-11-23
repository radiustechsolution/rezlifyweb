import localFont from "next/font/local";

/**
 * An elegant serif for the Boutique store look (DM Serif Display, kept in the project so builds
 * never reach out to Google Fonts. Licence: SIL Open Font License, fonts/DMSerifDisplay-OFL.txt).
 * Body text uses the site's own sans.
 */
const serif = localFont({
  src: [
    { path: "../fonts/dm-serif-display-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/dm-serif-display-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-store-serif",
  display: "swap",
});

/** Business webpages (name.rezlify.com): their own page only, no Rezlify header, footer or tab bar. */
export default function BusinessSiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className={serif.variable}>{children}</div>;
}
