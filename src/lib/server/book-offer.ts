import { cache } from "react";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { API_URL, clientIp } from "./laravel";

/** What the buying page shows, read on the server so search engines and link previews get the book's details. */
export type ServerOffer = { title: string; subtitle: string | null; author: string | null; price: number; hasCover: boolean; rating: number | null; ratingCount: number };

const pick = (d: Record<string, unknown>, camel: string, snake: string) => d[camel] ?? d[snake];

/** One read per page view, shared by the page and its metadata. Null when the book isn't for sale. */
export const getOffer = cache(async (token: string): Promise<ServerOffer | null> => {
  if (!/^[a-z0-9]{10}$/.test(token)) return null;
  try {
    const h = await headers();
    const send: Record<string, string> = { Accept: "application/json" };
    const ip = clientIp(h);
    if (ip && process.env.API_PROXY_KEY) {
      send["X-Client-IP"] = ip;
      send["X-Proxy-Key"] = process.env.API_PROXY_KEY;
    }
    const res = await fetch(`${API_URL}/public/books/${token}/sale`, { headers: send, cache: "no-store" });
    if (!res.ok) return null;
    const d = (await res.json())?.data as Record<string, unknown> | undefined;
    if (!d || typeof d.title !== "string") return null;
    const rating = Number(pick(d, "rating", "rating"));
    return {
      title: d.title,
      subtitle: typeof d.subtitle === "string" && d.subtitle.trim() ? d.subtitle.trim() : null,
      author: typeof d.author === "string" && d.author.trim() ? d.author.trim() : null,
      price: Number(d.price) || 0,
      hasCover: Boolean(pick(d, "hasCover", "has_cover")),
      rating: Number.isFinite(rating) && rating > 0 ? rating : null,
      ratingCount: Number(pick(d, "ratingCount", "rating_count")) || 0,
    };
  } catch {
    return null;
  }
});

const BASE = "https://rezlify.com";
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Title, description, share picture and address for a book's buying page. */
export async function offerMetadata(token: string): Promise<Metadata> {
  const offer = await getOffer(token);
  if (!offer) return { title: "Buy this book", robots: { index: false, follow: false } };
  const title = offer.author ? `${offer.title} by ${offer.author}` : offer.title;
  const description = [
    offer.subtitle,
    `${offer.author ? `A book by ${offer.author}. ` : ""}Buy and download it on Rezlify${offer.price > 0 ? ` for ${naira(offer.price)}` : ""}.`,
  ].filter(Boolean).join(". ").slice(0, 200);
  const url = `${BASE}/buy/${token}`;
  const images = offer.hasCover ? [{ url: `/api/buy/${token}/cover`, width: 1200, height: 1800, alt: `Cover of ${offer.title}` }] : undefined;
  return {
    title: { absolute: `${title} | Rezlify` },
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: { type: "book", url, title, description, siteName: "Rezlify", images },
    twitter: { card: offer.hasCover ? "summary_large_image" : "summary", title, description, images: images?.map((i) => i.url) },
  };
}

/** What search engines read about the book: a book with an author, a cover, a price and its real reviews. */
export function offerJsonLd(token: string, offer: ServerOffer) {
  const url = `${BASE}/buy/${token}`;
  return {
    "@context": "https://schema.org",
    "@type": "Book",
    name: offer.title,
    ...(offer.subtitle ? { alternativeHeadline: offer.subtitle } : {}),
    ...(offer.author ? { author: { "@type": "Person", name: offer.author } } : {}),
    ...(offer.hasCover ? { image: `${BASE}/api/buy/${token}/cover` } : {}),
    url,
    bookFormat: "https://schema.org/EBook",
    inLanguage: "en",
    offers: { "@type": "Offer", url, price: String(offer.price), priceCurrency: "NGN", availability: "https://schema.org/InStock" },
    ...(offer.rating && offer.ratingCount > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: offer.rating.toFixed(1), reviewCount: offer.ratingCount, bestRating: "5", worstRating: "1" } }
      : {}),
  };
}
