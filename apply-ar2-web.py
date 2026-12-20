import sys

path = "src/components/website/book/BookEditor.tsx"
s = open(path).read()
if "arrangeWithAi" in s:
    print("already applied")
    sys.exit(0)

edits = []

edits.append((
    'import { fillVerses, versesNote } from "@/lib/book-verses";\n',
    'import { fillVerses, versesNote } from "@/lib/book-verses";\nimport { arrangeText, type ArrangedChapter } from "@/lib/book-arrange";\n',
))

edits.append((
    '  const [verseBusy, setVerseBusy] = useState(false);\n',
    '  const [verseBusy, setVerseBusy] = useState(false);\n'
    '  const [arranging, setArranging] = useState(false);\n'
    '  const [arranged, setArranged] = useState<ArrangedChapter[] | null>(null);\n'
    '  const [arrangeLine, setArrangeLine] = useState("");\n',
))

edits.append((
    '  function addPasted(replace: boolean) {\n',
    '''  async function arrangeWithAi() {
    if (!pasted.trim() || arranging) return;
    setArranging(true);
    setArrangeLine("");
    try {
      const found = await arrangeText(pasted);
      if (found.length < 2) setArrangeLine("The AI could not find clear chapters in this text. You can arrange it yourself instead.");
      else setArranged(found);
    } catch (e) {
      setArrangeLine(e instanceof Error ? e.message : "The AI could not read your text just now. You can arrange it yourself instead.");
    } finally {
      setArranging(false);
    }
  }

  function acceptArranged(replace: boolean) {
    if (!arranged) return;
    const parts: BookChapter[] = arranged.map((c) => ({ ...newChapter(c.title), body: c.body }));
    const list = replace ? parts : [...chapters, ...parts];
    setChapters(list);
    setActive(replace ? 0 : chapters.length);
    setPasted("");
    setArranged(null);
    setArrangeLine("");
    setPasting(false);
  }

  function addPasted(replace: boolean) {
''',
))

edits.append((
    'Paste the whole text. Lines like "Point 1", "1. Grace", a heading in capitals, or "# Heading" start a new chapter. Without headings it stays one chapter, which you can split later.',
    'Paste your whole book, or just a chapter. Then choose how it is split into chapters.',
))

edits.append((
    'onChange={(e) => { setPasted(e.target.value); setVerseLine(""); }}',
    'onChange={(e) => { setPasted(e.target.value); setVerseLine(""); setArranged(null); setArrangeLine(""); }}',
))

card = 'className="rounded-[12px] border border-line-strong bg-card p-3 text-left hover:border-ink/40 disabled:opacity-40"'
edits.append((
    '''                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" disabled={!pasted.trim()} onClick={() => addPasted(false)} className={cn(smallButton, "bg-brand-500 text-white hover:bg-brand-500/90 border-transparent")}>{chapters.length ? "Add as new chapters" : "Make chapters"}</button>
                    {chapters.length > 0 && <button type="button" disabled={!pasted.trim()} onClick={() => addPasted(true)} className={smallButton}>Replace everything</button>}
''',
    '''                  {arranged ? (
                    <div className="space-y-2 rounded-[12px] border border-line-strong p-3">
                      <p className="m-0 text-[13px] font-semibold text-ink">The AI found {arranged.length} chapters. Your words are unchanged.</p>
                      <ol className="m-0 max-h-56 list-decimal space-y-1 overflow-y-auto pl-5 text-[13px]">
                        {arranged.map((c, i) => (
                          <li key={i}><span className="font-semibold text-ink">{c.title || "Untitled chapter"}</span> <span className="text-muted">· {words(c.body).toLocaleString()} words</span></li>
                        ))}
                      </ol>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => acceptArranged(false)} className={cn(smallButton, "bg-brand-500 text-white hover:bg-brand-500/90 border-transparent")}>{chapters.length ? "Add these chapters" : "Use these chapters"}</button>
                        {chapters.length > 0 && <button type="button" onClick={() => acceptArranged(true)} className={smallButton}>Replace everything</button>}
                        <button type="button" onClick={() => setArranged(null)} className={smallButton}>Back</button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button type="button" disabled={!pasted.trim() || arranging} onClick={() => void arrangeWithAi()} ''' + card + '''>
                        <span className="block text-[14px] font-extrabold text-ink">{arranging ? "Reading your text…" : "Arrange it for me"}</span>
                        <span className="mt-0.5 block text-[12.5px] text-muted">The AI finds the chapters and gives each one a title. Your words stay exactly as you wrote them.</span>
                      </button>
                      <button type="button" disabled={!pasted.trim() || arranging} onClick={() => addPasted(false)} ''' + card + '''>
                        <span className="block text-[14px] font-extrabold text-ink">I&apos;ll arrange it myself</span>
                        <span className="mt-0.5 block text-[12.5px] text-muted">Chapters start at lines like &quot;Chapter 1&quot; or &quot;# Heading&quot;. {chapters.length ? "They are added after your chapters. " : ""}You can split and edit them after.</span>
                      </button>
                    </div>
                  )}
                  {arrangeLine && <p role="status" className="m-0 text-[13px] font-semibold text-ink">{arrangeLine}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    {chapters.length > 0 && !arranged && <button type="button" disabled={!pasted.trim() || arranging} onClick={() => addPasted(true)} className={smallButton}>Replace everything with my own split</button>}
''',
))

edits.append((
    'onClick={() => { setPasting(false); setPasted(""); setVerseLine(""); }}',
    'onClick={() => { setPasting(false); setPasted(""); setVerseLine(""); setArranged(null); setArrangeLine(""); }}',
))

out = s
for old, new in edits:
    if out.count(old) != 1:
        print("FAILED:", old[:70].replace("\n", " "), out.count(old))
        sys.exit(1)
    out = out.replace(old, new)

open(path, "w").write(out)
print("patched", path)
