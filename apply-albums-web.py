#!/usr/bin/env python3
"""Photo albums on the website: the Photos section for Hearth and the album switches in the editor. Safe to run twice. Run from the rezlify-web folder."""
import sys
from pathlib import Path

def fail(msg):
    print("FAILED: " + msg)
    sys.exit(1)

def edit(path, steps):
    p = Path(path)
    if not p.exists():
        fail(f"{path} is missing")
    s = p.read_text()
    changed = False
    for guard, old, new in steps:
        if guard in s:
            continue
        if old is None:
            s, changed = s.rstrip("\n") + "\n\n" + new, True
            continue
        if s.count(old) != 1:
            fail(f"{path}: could not find the place for {guard!r} (found {s.count(old)})")
        s, changed = s.replace(old, new, 1), True
    if changed:
        p.write_text(s)
    print(("changed " if changed else "already done ") + path)

edit("src/lib/server/sites.ts", [("getSiteAlbums", None, '''/** One album the owner chose to show on the website. A locked one has no cover or pictures here. */
export type SiteAlbum = {
  title: string;
  token: string;
  eventDate: string | null;
  count: number;
  cover: string | null;
  locked: boolean;
  /** Its own page on the website, with the PIN, downloads and favourites. */
  url: string;
  photos: { url: string; width: number | null; height: number | null }[];
};

/** The albums switched on for this website. Live data, so a minute old at most; nothing if the call fails. */
export async function getSiteAlbums(name: string): Promise<SiteAlbum[]> {
  if (!/^[a-z0-9-]{3,30}$/.test(name)) return [];
  try {
    const res = await fetch(`${API_URL}/sites/${name}/albums`, { headers: { Accept: "application/json" }, next: { revalidate: 30, tags: [`site:${name}`] } });
    if (!res.ok) return [];
    const body = await res.json().catch(() => null);
    return Array.isArray(body?.data) ? body.data.map((a: unknown) => camelKeys<SiteAlbum>(a)) : [];
  } catch {
    return [];
  }
}
''')])

edit("src/lib/site-galleries.ts", [
    ("showcaseSiteId", "  cover: string | null;\n  photos: GalleryPhoto[];\n};", "  cover: string | null;\n  /** The website this project is shown on, when its owner switched \"Show on my website\" on. */\n  showcaseSiteId: string | null;\n  photos: GalleryPhoto[];\n};"),
    ("showcase_site_id", "  expires_at: string | null;\n}>;", "  expires_at: string | null;\n  showcase_site_id: string | null;\n}>;"),
])

edit("src/lib/site-builder.ts", [
    ('{ type: "albums"', '  { type: "books", label: "Sermon books" },\n];', '  { type: "books", label: "Sermon books" },\n  { type: "albums", label: "Photo albums" },\n];'),
    ("ALBUM_DESIGNS", 'export const BOOK_DESIGNS: string[] = ["hearth"];', 'export const BOOK_DESIGNS: string[] = ["hearth"];\nexport const ALBUM_DESIGNS: string[] = ["hearth"];'),
    ("t.type !== \"albums\"", '(t.type !== "books" || (template !== undefined && BOOK_DESIGNS.includes(template)))', '(t.type !== "books" || (template !== undefined && BOOK_DESIGNS.includes(template))) && (t.type !== "albums" || (template !== undefined && ALBUM_DESIGNS.includes(template)))'),
    ('{ key: "mosaic", label: "One big album and the rest around it" }', '      { key: "list", label: "A list with the story of each book" },\n    ],\n  },', '      { key: "list", label: "A list with the story of each book" },\n    ],\n    albums: [\n      { key: "cards", label: "Album cards" },\n      { key: "strip", label: "A sliding strip" },\n      { key: "mosaic", label: "One big album and the rest around it" },\n    ],\n  },'),
    ('  albums: { title: "Photos"', '  books: { title: "Sermon books"', '  albums: { title: "Photos", intro: "Moments from our services and events." },\n  books: { title: "Sermon books"'),
])

edit("src/components/site-templates/hearth/Hearth.tsx", [
    ('import { Albums }', 'import { Books, type Book } from "./Books";', 'import { Albums } from "./Albums";\nimport { Books, type Book } from "./Books";'),
    ('case "albums"', '    case "books": {', '''    case "albums":
      return (
        <Albums
          site={site}
          layout={section.variant ?? "cards"}
          render={(body) => wrap(<><Heading title={text(c, "title", "Photos")} intro={text(c, "intro", "Moments from our services and events.")} />{body}</>, "photos")}
        />
      );

    case "books": {'''),
])

edit("src/components/website/builder/SectionEditor.tsx", [
    ("siteId,", "{ section, template, busy, pages, home,", "{ section, template, siteId, busy, pages, home,"),
    ("siteId?: string", "}: { section: SiteSection; template: string; busy: boolean;", "}: { section: SiteSection; template: string; siteId?: string; busy: boolean;"),
    ('import { AlbumPicker }', 'import { ProductPicker } from "./ProductPicker";', 'import { AlbumPicker } from "./AlbumPicker";\nimport { ProductPicker } from "./ProductPicker";'),
    ("<AlbumPicker", '      {slots.length > 0 && (\n        <Group title="Photos"', '''      {section.type === "albums" && siteId && (
        <Group title="Which albums" icon="gallery" defaultOpen>
          <AlbumPicker siteId={siteId} busy={busy} />
        </Group>
      )}
      {slots.length > 0 && (
        <Group title="Photos"'''),
])

edit("src/components/website/WebsiteBuilder.tsx", [
    ("template={site.templateKey}\n              siteId={site.id}", "              template={site.templateKey}\n              busy={busy}\n              pages=", "              template={site.templateKey}\n              siteId={site.id}\n              busy={busy}\n              pages="),
])
