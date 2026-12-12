#!/usr/bin/env python3
"""Adds the Sermon books section to the builder (for Hearth). Safe to run twice. Run from the rezlify-web folder."""
import sys
from pathlib import Path

p = Path("src/lib/site-builder.ts")
s = p.read_text()
changed = False

def swap(guard, old, new, what):
    global s, changed
    if guard in s:
        return
    if s.count(old) != 1:
        print(f"FAILED: src/lib/site-builder.ts: could not find {what}")
        sys.exit(1)
    s = s.replace(old, new, 1)
    changed = True

swap('{ type: "books", label: "Sermon books" }',
     '  { type: "logos", label: "Brands" },\n];',
     '  { type: "logos", label: "Brands" },\n  { type: "books", label: "Sermon books" },\n];\n\n/** Sections only some designs have. Each lists itself here, and only those offer them. */\nexport const BOOK_DESIGNS: string[] = ["hearth"];',
     "the end of the section types")

swap('BOOK_DESIGNS.includes(template)',
     "  SECTION_TYPES.filter((t) => !STORE_SECTION_TYPES.includes(t.type) || (template !== undefined && STORE_DESIGNS.includes(template)));",
     '  SECTION_TYPES.filter((t) => (t.type !== "books" || (template !== undefined && BOOK_DESIGNS.includes(template))) && (!STORE_SECTION_TYPES.includes(t.type) || (template !== undefined && STORE_DESIGNS.includes(template))));',
     "the list of sections an owner may add")

swap('{ key: "shelf", label: "A shelf of covers" }',
     '      { key: "player", label: "A player with a playlist" },\n    ],\n  },',
     '      { key: "player", label: "A player with a playlist" },\n    ],\n    books: [\n      { key: "shelf", label: "A shelf of covers" },\n      { key: "featured", label: "One large book and the rest below" },\n      { key: "list", label: "A list with the story of each book" },\n    ],\n  },',
     "Hearth's section looks")

BOOKS_LIST = '    books: { noun: "book", fields: [{ key: "title", label: "Book title" }, { key: "series", label: "Series, like Prayer" }, { key: "text", label: "What the book is about", long: true }, { key: "photo", label: "Cover picture (we make one if you leave this)", photo: true }, { key: "price", label: "Price, like ₦2,000 (write Free for a free book)" }, { key: "pages", label: "Size, like 64 pages" }, { key: "readUrl", label: "Link to read it online" }, { key: "pdfUrl", label: "Link to the PDF (free books)" }, { key: "buyUrl", label: "Link to buy it (priced books)" }] },\n'
swap('books: { noun: "book"',
     '  hearth: {\n    ministries: {',
     '  hearth: {\n' + BOOKS_LIST + '    ministries: {',
     "Hearth's row lists")

swap('  books: { title: "Sermon books"',
     '  logos: { title: "Brands we sell", items: [{ name: "Brand name", photo: "" }] },\n};',
     '  logos: { title: "Brands we sell", items: [{ name: "Brand name", photo: "" }] },\n  books: { title: "Sermon books", intro: "Messages you can read, keep and share.", items: [{ title: "Book title", series: "", text: "What the book is about.", photo: "", price: "Free", pages: "", readUrl: "", pdfUrl: "", buyUrl: "" }] },\n};',
     "the starter words for new sections")

if changed:
    p.write_text(s)
    print("changed src/lib/site-builder.ts")
else:
    print("already done src/lib/site-builder.ts")
