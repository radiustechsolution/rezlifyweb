#!/usr/bin/env python3
"""Adds the film grain choice to the builder (shown for Hearth). Safe to run twice. Run from the rezlify-web folder."""
import sys
from pathlib import Path

def edit(path, pairs):
    p = Path(path)
    s = p.read_text()
    changed = False
    for guard, old, new in pairs:
        if guard in s:
            continue
        if s.count(old) != 1:
            print(f"FAILED: {path}: expected one place for: {old[:80]!r} (found {s.count(old)})")
            sys.exit(1)
        s = s.replace(old, new, 1)
        changed = True
    if changed:
        p.write_text(s)
    print(("changed " if changed else "already done ") + path)

edit("src/lib/server/sites.ts", [
    ('grain?: "off"', '  mode: "light" | "dark";\n  colors: Record<string, string>;', '  mode: "light" | "dark";\n  /** The film grain behind a design that has one. Empty means the design\'s own default. */\n  grain?: "off" | "subtle" | "film" | null;\n  colors: Record<string, string>;'),
])
edit("src/lib/site-builder.ts", [
    ('grain?: "off"', '  templateKey: string;\n  mode: "light" | "dark";\n  colors: Record<string, string>;\n  title: string;\n  tagline: string | null;\n  logoPath: string | null;\n  /** How a logo', '  templateKey: string;\n  mode: "light" | "dark";\n  grain?: "off" | "subtle" | "film" | null;\n  colors: Record<string, string>;\n  title: string;\n  tagline: string | null;\n  logoPath: string | null;\n  /** How a logo'),
    ('grain: "off" | "subtle" | "film" | null;', 'export const saveSite = (input: Partial<{ mode: "light" | "dark"; colors:', 'export const saveSite = (input: Partial<{ mode: "light" | "dark"; grain: "off" | "subtle" | "film" | null; colors:'),
])
GRAIN = '''      {site.templateKey === "hearth" && (
        <div>
          <p className="m-0 text-sm font-semibold">Film grain</p>
          <p className="m-0 text-[13px] text-muted">A fine texture behind the whole page. It never covers your words or photos.</p>
          <div className="mt-1.5 inline-flex rounded-[12px] border border-line-strong p-1">
            {([["off", "Off"], ["subtle", "Subtle"], ["film", "Film"]] as const).map(([value, label]) => (
              <button key={value} type="button" disabled={busy} aria-pressed={(site.grain ?? "subtle") === value} onClick={() => void onSave({ grain: value })} className={cn("h-9 rounded-[9px] px-4 text-sm font-semibold", (site.grain ?? "subtle") === value ? "bg-ink text-white" : "text-muted hover:text-ink")}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

'''
edit("src/components/website/builder/SiteSettings.tsx", [
    ("Film grain", '      <div>\n        <p className="m-0 text-sm font-semibold">Colours</p>', GRAIN + '      <div>\n        <p className="m-0 text-sm font-semibold">Colours</p>'),
])
