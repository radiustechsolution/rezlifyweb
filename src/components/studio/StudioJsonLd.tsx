import { studioJsonLd } from "@/lib/studio-seo";

/** Structured data for the Studio, so search engines know what it is. */
export function StudioJsonLd() {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(studioJsonLd) }} />;
}
