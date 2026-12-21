import type { Metadata } from "next";

/** How Rezlify Studio (studio.rezlify.com) appears in search results and in shared links. */
export const STUDIO_URL = "https://studio.rezlify.com";
export const STUDIO_TITLE = "Rezlify Studio: build your website, turn sermons into books, sell online";
export const STUDIO_DESCRIPTION =
  "Make a website for your business or church, turn a sermon or talk into a published book, share client galleries and take orders and payments. Free to start, made for Nigeria.";

/** The metadata for a public Studio page. `path` is the address on studio.rezlify.com, e.g. "/" or "/login". */
export function studioMetadata(path: string, title: string = STUDIO_TITLE): Metadata {
  const url = `${STUDIO_URL}${path === "/" ? "/" : path}`;
  return {
    title: { absolute: title },
    description: STUDIO_DESCRIPTION,
    keywords: [
      "website builder Nigeria",
      "church website",
      "sermon to book",
      "publish a book",
      "business website",
      "online store Nigeria",
      "photo gallery for clients",
      "Rezlify Studio",
    ],
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: "Rezlify Studio",
      locale: "en_NG",
      url,
      title,
      description: STUDIO_DESCRIPTION,
    },
    twitter: { card: "summary_large_image", title, description: STUDIO_DESCRIPTION },
  };
}

/** What search engines read about the Studio as a product. */
export const studioJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Rezlify Studio",
  url: `${STUDIO_URL}/`,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description: STUDIO_DESCRIPTION,
  offers: { "@type": "Offer", price: "0", priceCurrency: "NGN" },
  publisher: { "@type": "Organization", name: "Rezlify", url: "https://rezlify.com" },
};
