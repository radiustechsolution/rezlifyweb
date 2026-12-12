#!/usr/bin/env python3
"""Registers the Hearth church design. Safe to run twice: every edit checks first. Run from the rezlify-web folder."""
import re, sys
from pathlib import Path

def edit(path, pairs):
    p = Path(path)
    s = p.read_text()
    changed = False
    for guard, old, new in pairs:
        if guard in s:
            continue
        if old not in s:
            print(f"FAILED: {path}: could not find: {old[:70]!r}")
            sys.exit(1)
        s = s.replace(old, new, 1)
        changed = True
    if changed:
        p.write_text(s)
    print(("changed " if changed else "already done ") + path)

edit("src/components/site-templates/index.tsx", [
    ('from "./hearth/Hearth"', 'import { Glow } from "./glow/Glow";', 'import { Glow } from "./glow/Glow";\nimport { Hearth } from "./hearth/Hearth";'),
    ('case "hearth":', '    case "glow":\n      return <Glow site={site} page={page} />;', '    case "glow":\n      return <Glow site={site} page={page} />;\n    case "hearth":\n      return <Hearth site={site} page={page} />;'),
    ('<Hearth site={site} page={shop} product', '  if (site.templateKey === "glow") return <Glow site={site} page={shop} product={product} />;', '  if (site.templateKey === "glow") return <Glow site={site} page={shop} product={product} />;\n  if (site.templateKey === "hearth") return <Hearth site={site} page={shop} product={product} />;'),
    ('<Hearth site={site} page={shop} lookup', '  if (site.templateKey === "glow") return <Glow site={site} page={shop} lookup />;', '  if (site.templateKey === "glow") return <Glow site={site} page={shop} lookup />;\n  if (site.templateKey === "hearth") return <Hearth site={site} page={shop} lookup />;'),
])

edit("src/lib/site-builder.ts", [
    ('"anchor", "hearth"]', '"lens", "aura", "volt", "anchor"];', '"lens", "aura", "volt", "anchor", "hearth"];'),
    ('hearth: ["Give", "your giving section"]', 'tech: ["Chat on Rezlify", "Chat on Rezlify"], volt: ["Get a quote", "your quote section"],', 'tech: ["Chat on Rezlify", "Chat on Rezlify"], volt: ["Get a quote", "your quote section"],\n  hearth: ["Give", "your giving section"],'),
    ('hearth: ["Plan your visit", "Watch a message"]', '    volt: ["Get a free quote", "Message us"],\n  };', '    volt: ["Get a free quote", "Message us"],\n    hearth: ["Plan your visit", "Watch a message"],\n  };'),
    ('["anchor", "grace", "haven", "hearth"]', '["anchor", "grace", "haven"].includes(template)', '["anchor", "grace", "haven", "hearth"].includes(template)'),
    ('type === "about" && template === "hearth"', '  if (type === "contact" && (variant === "default" || !variant) && CONTACT_BUTTON_DESIGNS.includes(template)) {',
     '  if (type === "about" && template === "hearth") return [{ key: "buttonLabel", title: "Button under the mission (shows once you add words)", usual: "your about page", look: "outline" }];\n  if (type === "contact" && (variant === "default" || !variant) && CONTACT_BUTTON_DESIGNS.includes(template)) {'),
    ('  hearth: {\n    hero:', '  grace: {\n    hero: [{ key: "welcome", label: "Words over one big photo" }],',
     '  hearth: {\n    hero: [{ key: "tilted", label: "Headline beside two tilted photos" }],\n    about: [{ key: "mission", label: "Mission statement card" }],\n    sermons: [{ key: "featured", label: "One large message and the rest below" }],\n  },\n  grace: {\n    hero: [{ key: "welcome", label: "Words over one big photo" }],'),
    ('variant === "tilted"', '      return variant === "photo-pill"\n        ? [{ key: "photo", label: "Photo in the headline", many: false }, { key: "photos", label: "Sliding photos", many: true }]',
     '      return variant === "tilted"\n        ? [{ key: "photos", label: "Two photos (the first is the larger one)", many: true }]\n        : variant === "photo-pill"\n        ? [{ key: "photo", label: "Photo in the headline", many: false }, { key: "photos", label: "Sliding photos", many: true }]'),
    ('const ICON_DESIGNS = ["hearth", ', 'const ICON_DESIGNS = ["studio"', 'const ICON_DESIGNS = ["hearth", "studio"'),
    ('  hearth: {\n    ministries: {', '  grace: {\n    about: { noun: "value"',
     '''  hearth: {
    ministries: { noun: "team", fields: [{ key: "name", label: "Team name" }, { key: "text", label: "One line about it", long: true }, { key: "photo", label: "Photo", photo: true }] },
    events: { noun: "event", fields: [{ key: "name", label: "Event name" }, { key: "day", label: "Day, like 14" }, { key: "month", label: "Month, like NOV" }, { key: "time", label: "Time" }, { key: "place", label: "Place" }, { key: "text", label: "A few words about it", long: true }, { key: "photo", label: "Photo", photo: true }] },
    sermons: { noun: "message", fields: [{ key: "title", label: "Title" }, { key: "speaker", label: "Speaker" }, { key: "date", label: "Date" }, { key: "length", label: "Length, like 48 min" }, { key: "text", label: "A few words about it (shown on the first message)", long: true }, { key: "photo", label: "Thumbnail (a YouTube video shows its own picture when you leave this empty)", photo: true }, { key: "videoUrl", label: "Video link (YouTube plays on the page)" }, { key: "audioUrl", label: "Audio link (plays on the page)" }] },
    give: { noun: "gift", fields: [{ key: "title", label: "Kind of gift, like Tithe" }, { key: "text", label: "One line", long: true }] },
    reviews: { noun: "story", fields: [{ key: "name", label: "Name" }, { key: "text", label: "Their testimony", long: true }, { key: "role", label: "Where they are from" }, { key: "photo", label: "Their photo (optional)", photo: true }] },
  },
  grace: {
    about: { noun: "value"'''),
])
