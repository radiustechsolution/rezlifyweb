#!/usr/bin/env python3
"""Adds the Messages layout choices (grid, list, player with playlist) to the builder. Safe to run twice. Run from the rezlify-web folder."""
import sys
from pathlib import Path

p = Path("src/lib/site-builder.ts")
s = p.read_text()
guard = '{ key: "player", label: "A player with a playlist" }'
old = '    sermons: [{ key: "featured", label: "One large message and the rest below" }],\n  },\n  grace'
new = '    sermons: [\n      { key: "featured", label: "One large message and the rest below" },\n      { key: "grid", label: "Cards in a grid" },\n      { key: "list", label: "A list with Watch and Listen" },\n      { key: "player", label: "A player with a playlist" },\n    ],\n  },\n  grace'
if guard in s:
    print("already done src/lib/site-builder.ts")
elif s.count(old) == 1:
    p.write_text(s.replace(old, new, 1))
    print("changed src/lib/site-builder.ts")
else:
    print("FAILED: src/lib/site-builder.ts: could not find the Hearth messages layouts")
    sys.exit(1)
