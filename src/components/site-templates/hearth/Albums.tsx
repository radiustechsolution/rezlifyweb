import type { ReactNode } from "react";
import { getSiteAlbums, type PublishedSite, type SiteAlbum } from "@/lib/server/sites";
import { AlbumView } from "./AlbumView";

const SAMPLE: SiteAlbum[] = [
  { title: "Sunday service", token: "", eventDate: null, count: 24, cover: null, locked: false, url: "#", photos: [] },
  { title: "Youth camp", token: "", eventDate: null, count: 58, cover: null, locked: false, url: "#", photos: [] },
  { title: "Christmas carols", token: "", eventDate: null, count: 31, cover: null, locked: false, url: "#", photos: [] },
];

/** The same three, named for a photographer. */
const LENS_SAMPLE: SiteAlbum[] = ["Tola and Femi", "Adaeze at 30", "Product launch"].map((title, i) => ({ ...SAMPLE[i], title }));

/**
 * The owner's albums on the website. They are live: whatever the owner switched on shows here, a minute later at most.
 * A live website with none shows no Photos section at all; the editor's preview says how to add one.
 */
export async function Albums({ site, layout, render }: { site: PublishedSite; layout: string; render: (body: ReactNode) => ReactNode }) {
  const preview = Boolean(site.basePath);
  const albums = site.name === "preview" ? (site.templateKey === "lens" ? LENS_SAMPLE : SAMPLE) : await getSiteAlbums(site.name);

  if (albums.length === 0) {
    if (!preview) return null;
    return render(
      <div className="hr-card p-7 text-base" style={{ color: "var(--an-mu)" }}>
        Your photo albums will show here. In the editor, open this section and switch an album on.
      </div>,
    );
  }

  return render(<AlbumView albums={albums} layout={layout} sample={site.name === "preview"} />);
}
