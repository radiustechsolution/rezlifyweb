import type { ReactNode } from "react";
import type { PublishedSite } from "@/lib/server/sites";

/** The website's name at the top and bottom of a page: its logo when it has one, else the little mark and the name. */
export function SiteMark({ site, children, height = "h-9 md:h-12" }: { site: PublishedSite; children: ReactNode; height?: string }) {
  if (site.logoPath) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={site.logoPath} alt={site.title} className={`block w-auto max-w-[60vw] ${height}`} />;
  }
  return (
    <>
      {children}
      {site.title}
    </>
  );
}
