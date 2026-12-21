import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuyBook } from "@/components/website/book/BuyBook";
import { getOffer, offerJsonLd, offerMetadata } from "@/lib/server/book-offer";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ paid?: string }> };

/** The book's title, author, cover and price for search engines and link previews. A book not for sale stays hidden. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  return offerMetadata(token);
}

export default async function BuyPage({ params, searchParams }: Props) {
  const { token } = await params;
  if (!/^[a-z0-9]{10}$/.test(token)) notFound();
  const { paid } = await searchParams;
  const offer = await getOffer(token);
  const ld = offer ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(offerJsonLd(token, offer)).replace(/</g, "\\u003c") }} /> : null;
  return <>{ld}<BuyBook token={token} paid={paid && /^BS-[A-Z0-9]{12}$/.test(paid) ? paid : null} /></>;
}
