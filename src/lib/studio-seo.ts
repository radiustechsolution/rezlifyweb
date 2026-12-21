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

/** Questions people ask before they start. Shown on the Studio home and given to search engines as an FAQ. */
export const studioFaq: [string, string][] = [
  ["Is Rezlify Studio free?", "Yes. You can sign up, build a website and write a book for free. Some extras, such as publishing a book for sale, have a small fee that is shown before you pay."],
  ["Can I turn a sermon recording into a book?", "Yes. Upload your recording, choose Sermon, and Rezlify writes out the message, arranges it into chapters and writes it as a book. You check it before anything changes."],
  ["Do I need to know how to build websites?", "No. Pick a design, change the words and pictures, and publish. Your website gets its own address on rezlify.com."],
  ["How do buyers pay?", "Buyers pay safely through Paystack, and you can follow every order in the Studio."],
  ["Can I use it on my phone?", "Yes. The Studio works in the browser on phones and computers, in light or dark mode."],
];
