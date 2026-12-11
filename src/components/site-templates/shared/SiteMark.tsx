import type { ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";

/**
 * The website's name at the top and bottom of a page: its logo when it has one.
 * Until the owner adds a logo, the Rezlify mark stands in for it, with the name beside it.
 */
export function SiteMark({ site, height = "h-9 md:h-12" }: { site: PublishedSite; children?: ReactNode; height?: string }) {
  if (site.logoPath) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={site.logoPath} alt={site.title} className={`block w-auto max-w-[60vw] ${height}`} />;
  }
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="" aria-hidden="true" className="block size-7 shrink-0 rounded-[8px] md:size-8" />
      {site.title}
    </>
  );
}
