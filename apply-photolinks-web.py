#!/usr/bin/env python3
"""Photo links for Hearth: "See photos" on events, and a Photos link in the footer. Safe to run twice. Run from the rezlify-web folder."""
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
        if s.count(old) != 1:
            fail(f"{path}: could not find the place for {guard!r} (found {s.count(old)})")
        s, changed = s.replace(old, new, 1), True
    if changed:
        p.write_text(s)
    print(("changed " if changed else "already done ") + path)

H = "src/components/site-templates/hearth/Hearth.tsx"
edit(H, [
    ("photosUrl?: string", "place?: string; text?: string; photo?: string }>(c);\n      return wrap(\n        <>\n          <Heading title={text(c, \"title\", \"Upcoming events\")}",
     "place?: string; text?: string; photo?: string; photosUrl?: string }>(c);\n      return wrap(\n        <>\n          <Heading title={text(c, \"title\", \"Upcoming events\")}"),
    ("See photos", '''              <a key={i} href={visit} className="hr-card an-rv flex flex-wrap overflow-hidden no-underline">
                <div className="flex-[1_1_380px] p-7 md:p-9">
                  <div className="hr-h text-2xl">{e.name}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {e.place && <span className="hr-chip" style={{ borderColor: i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)", color: i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)" }}>{e.place}</span>}
                    {(e.day || e.month) && <span className="hr-chip">{[e.day, e.month].filter(Boolean).join(" ")}</span>}
                    {e.time && <span className="hr-chip">{e.time}</span>}
                  </div>
                  {e.text && <p className="mb-0 mt-4 text-base leading-[1.6]" style={muted}>{e.text}</p>}
                </div>
                <Pic src={e.photo} label={e.name ?? "event"} className="min-h-[220px] flex-[1_1_380px]" />
              </a>''',
     '''              <div key={i} className="hr-card an-rv flex flex-wrap overflow-hidden">
                <div className="flex-[1_1_380px] p-7 md:p-9">
                  <a href={visit} className="block text-inherit no-underline">
                    <div className="hr-h text-2xl">{e.name}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {e.place && <span className="hr-chip" style={{ borderColor: i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)", color: i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)" }}>{e.place}</span>}
                      {(e.day || e.month) && <span className="hr-chip">{[e.day, e.month].filter(Boolean).join(" ")}</span>}
                      {e.time && <span className="hr-chip">{e.time}</span>}
                    </div>
                    {e.text && <p className="mb-0 mt-4 text-base leading-[1.6]" style={muted}>{e.text}</p>}
                  </a>
                  {safeUrl(e.photosUrl) && <a href={safeUrl(e.photosUrl) ?? undefined} className="hr-btn mt-5">See photos</a>}
                </div>
                <Pic src={e.photo} label={e.name ?? "event"} className="min-h-[220px] flex-[1_1_380px]" />
              </div>'''),
    ("#photos", '''            {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}''',
     '''            {menu.map((p) => <a key={p.key} href={slugHref(site, p.slug)} className="no-underline">{p.title}</a>)}
            {photoPage && <a href={`${slugHref(site, photoPage.slug)}#photos`} className="no-underline">Photos</a>}'''),
    ("const photoPage", "  const menu = site.pages.filter((p) => p.showInMenu);\n  const { phone, email, address, hours } = site.contact;\n  const label =",
     "  const menu = site.pages.filter((p) => p.showInMenu);\n  const photoPage = site.pages.find((p) => p.sections.some((s) => s.type === \"albums\"));\n  const { phone, email, address, hours } = site.contact;\n  const label ="),
])

L = "src/lib/site-builder.ts"
edit(L, [
    ('key: "photosUrl"', '{ key: "text", label: "A few words about it", long: true }, { key: "photo", label: "Photo", photo: true }] },\n    sermons: { noun: "message"',
     '{ key: "text", label: "A few words about it", long: true }, { key: "photo", label: "Photo", photo: true }, { key: "photosUrl", label: "Link to its photos (paste a gallery link)" }] },\n    sermons: { noun: "message"'),
])
