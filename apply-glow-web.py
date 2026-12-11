#!/usr/bin/env python3
"""Wires Glow into the shared web files. Safe to run twice. Run from the web folder."""
import pathlib, re, sys

def load(path): return pathlib.Path(path).read_text()
def save(path, s): pathlib.Path(path).write_text(s)

IDX = "src/components/site-templates/index.tsx"
s = load(IDX)
if "import { Glow }" in s:
    print("ok   index.tsx (already done)")
else:
    def once(old, new):
        global s
        if s.count(old) != 1: sys.exit(f"STOP index.tsx: expected one match for {old[:60]!r}, found {s.count(old)}")
        s = s.replace(old, new)
    once('import { Market } from "./market/Market";\n', 'import { Market } from "./market/Market";\nimport { Glow } from "./glow/Glow";\n')
    once('    case "market":\n      return <Market site={site} page={page} />;\n', '    case "market":\n      return <Market site={site} page={page} />;\n    case "glow":\n      return <Glow site={site} page={page} />;\n')
    once('  if (site.templateKey === "market") return <Market site={site} page={shop} product={product} />;\n', '  if (site.templateKey === "market") return <Market site={site} page={shop} product={product} />;\n  if (site.templateKey === "glow") return <Glow site={site} page={shop} product={product} />;\n')
    once('  if (site.templateKey === "market") return <Market site={site} page={shop} lookup />;\n', '  if (site.templateKey === "market") return <Market site={site} page={shop} lookup />;\n  if (site.templateKey === "glow") return <Glow site={site} page={shop} lookup />;\n')
    save(IDX, s); print("edit index.tsx")

SB = "src/lib/site-builder.ts"
s = load(SB)
if '"market", "glow"' in s:
    print("ok   site-builder.ts (already done)")
else:
    # the lists of designs
    n = s.count('"market"]') + s.count('"market", "haven"')
    s = s.replace('"market"];', '"market", "glow"];')
    s = s.replace('"studio", "market", "haven"', '"studio", "market", "glow", "haven"')
    # the two per-design blocks
    def dup(s, start_pat):
        m = re.search(start_pat, s, re.M)
        if not m: sys.exit(f"STOP site-builder.ts: no block {start_pat!r}")
        i = m.start()
        j = s.index("\n  },\n", i) + len("\n  },\n")
        block = s[i:j]
        return s[:j] + block.replace("  market: {", "  glow: {", 1) + s[j:]
    s = dup(s, r"^  market: \{\n    hero: \[")
    s = dup(s, r'^  market: \{\n    "hero:slider"')
    s = s.replace('market: ["Shop now", "my shop"],', 'market: ["Shop now", "my shop"], glow: ["Shop now", "my shop"],', 1)
    # Glow's own words
    s = s.replace('{ key: "split", label: "Soft panel with a photo and a delivery promise" },', '{ key: "split", label: "Soft panel with a photo and a delivery promise" },', 1)
    save(SB, s); print("edit site-builder.ts")
