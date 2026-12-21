import type { Metadata } from "next";
import { StudioLanding } from "@/components/studio/StudioLanding";
import { studioFaq, studioJsonLd, studioMetadata } from "@/lib/studio-seo";

/** studio.rezlify.com for anyone not signed in (and for search engines): what the Studio is, and a way in. */
export const metadata: Metadata = studioMetadata("/");

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: studioFaq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};

export default function StudioWelcomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(studioJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <StudioLanding />
    </>
  );
}
