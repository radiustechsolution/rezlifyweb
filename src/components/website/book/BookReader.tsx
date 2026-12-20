"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PAGE_H, PAGE_W, paginateBook, type PagedBook } from "@/lib/book-pages";
import { ReviewsBox } from "./ReviewsBox";
import { downloadPublicPdf, fetchPublicContent, fetchPublicMeta, readsText, type PublicBook, type PublicMeta } from "@/lib/public-book";
import { SiteError } from "@/lib/site-builder";
import { PageView, TitlePage, useWidth } from "./BookPreview";
import { BookForSale } from "./BookForSale";

type Phase = { k: "loading" } | { k: "missing" } | { k: "pin"; error: string } | { k: "ready" } | { k: "error"; message: string };
type Leaf = { key: string; html?: string; folio?: number; opening?: boolean; title?: boolean; end?: boolean };

const button = "inline-flex h-11 items-center justify-center rounded-[12px] px-5 text-[15px] font-bold disabled:opacity-50";
const primary = `${button} bg-ink text-card hover:opacity-90`;
const quiet = `${button} border border-line-strong bg-card text-ink hover:border-ink/40`;

const keep = (key: string, value: string | null) => {
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch {
    /* a private window may refuse; the reader still works */
  }
};
const recall = (key: string) => {
  try {
    return window.sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};
const remember = (key: string, value: string | null) => {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
};
const remembered = (key: string) => {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};

const paragraphsOf = (body: string, keepLines = false) => body.split(/\n\s*\n/).map((p) => (keepLines ? p.replace(/[ \t]*\n[ \t]*/g, "\n") : p.replace(/\s*\n\s*/g, " ")).trim()).filter(Boolean);

function Centered({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col items-center justify-center gap-4 px-6 py-10 text-center text-ink">{children}</main>;
}

/** The page a person lands on from a shared link: asks for the PIN if there is one, then shows the book. */
export function BookReader({ token }: { token: string }) {
  const [phase, setPhase] = useState<Phase>({ k: "loading" });
  const [meta, setMeta] = useState<PublicMeta | null>(null);
  const [book, setBook] = useState<PublicBook | null>(null);
  const [view, setView] = useState<"start" | "pages" | "text">("start");
  const [busy, setBusy] = useState(false);
  const [pinText, setPinText] = useState("");
  const pin = useRef("");
  const pinKey = `rzbook-pin-${token}`;
  const posKey = `rzbook-pos-${token}`;
  const [index, setIndex] = useState(0);
  const [chapter, setChapter] = useState(0);

  const open = useCallback(
    async (given: string, quietly: boolean) => {
      setBusy(true);
      try {
        const b = await fetchPublicContent(token, given);
        pin.current = given;
        if (given) keep(pinKey, given);
        setBook(b);
        setPhase({ k: "ready" });
      } catch (e) {
        if (e instanceof SiteError && (e.status === 403 || e.status === 429)) {
          keep(pinKey, null);
          setPhase({ k: "pin", error: quietly ? "" : e.message });
        } else if (e instanceof SiteError && e.status === 404) setPhase({ k: "missing" });
        else setPhase({ k: "error", message: e instanceof Error ? e.message : "This book could not be opened." });
      } finally {
        setBusy(false);
      }
    },
    [token, pinKey],
  );

  useEffect(() => {
    let live = true;
    fetchPublicMeta(token)
      .then((m) => {
        if (!live) return;
        setMeta(m);
        if (!m.hasPin) void open("", true);
        else {
          const saved = recall(pinKey);
          if (saved) void open(saved, true);
          else setPhase({ k: "pin", error: "" });
        }
      })
      .catch((e) => {
        if (!live) return;
        if (e instanceof SiteError && e.status === 404) setPhase({ k: "missing" });
        else setPhase({ k: "error", message: e instanceof Error ? e.message : "This book could not be opened." });
      });
    return () => {
      live = false;
    };
  }, [token, open, pinKey]);

  const paged = useMemo(() => (book ? paginateBook({ design: book.design, settings: book.settings, chapters: book.chapters }) : null), [book]);
  const leaves = useMemo<Leaf[]>(
    () =>
      paged
        ? [{ key: "title", title: true }, ...paged.contents.map((html, i) => ({ key: `c${i}`, html })), ...paged.pages.map((p) => ({ key: `p${p.folio}`, html: p.html, folio: p.folio, opening: p.opening })), ...(book?.locked ? [{ key: "end", end: true }] : [])]
        : [],
    [paged, book],
  );

  useEffect(() => {
    if (!book) return;
    const n = Number(remembered(posKey));
    if (Number.isInteger(n) && n > 0) setIndex(n);
  }, [book, posKey]);
  useEffect(() => {
    if (book && view !== "start") remember(posKey, String(index));
  }, [book, view, index, posKey]);

  if (phase.k === "loading") return <Centered><p className="m-0 text-sm text-muted">Opening the book…</p></Centered>;
  if (phase.k === "missing")
    return (
      <Centered>
        <h1 className="m-0 text-xl font-extrabold">This book is not available</h1>
        <p className="m-0 text-sm text-muted">The link may have been turned off or replaced. Ask the person who sent it for a new link.</p>
      </Centered>
    );
  if (phase.k === "error")
    return (
      <Centered>
        <h1 className="m-0 text-xl font-extrabold">Could not open the book</h1>
        <p role="alert" className="m-0 text-sm text-muted">{phase.message}</p>
        <button type="button" onClick={() => window.location.reload()} className={quiet}>Try again</button>
      </Centered>
    );
  if (phase.k === "pin")
    return (
      <Centered>
        <h1 className="m-0 font-serif text-2xl">{meta?.title ?? "This book"}</h1>
        {meta?.author && <p className="m-0 text-sm text-muted">{meta.author}</p>}
        {readsText(meta?.reads) && <p className="m-0 text-xs text-muted">{readsText(meta?.reads)}</p>}
        <form
          className="flex w-full flex-col items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!/^\d{4}$/.test(pinText)) {
              setPhase({ k: "pin", error: "Enter the 4-digit PIN." });
              return;
            }
            void open(pinText, false);
          }}
        >
          <label htmlFor="pin" className="text-sm text-muted">Enter the PIN you were given to read this book</label>
          <input id="pin" value={pinText} onChange={(e) => setPinText(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" autoComplete="one-time-code" autoFocus className="h-14 w-40 rounded-[12px] border border-line-strong bg-card text-center text-2xl tracking-[0.5em] text-ink" />
          {phase.error && <p role="alert" className="m-0 text-sm font-semibold">{phase.error}</p>}
          <button type="submit" disabled={busy} className={`${primary} w-full`}>{busy ? "Opening…" : "Open book"}</button>
        </form>
      </Centered>
    );

  if (!book || !paged) return null;

  if (book.locked && book.chapters.length === 0) return <BookForSale token={token} book={book} />;

  if (view === "start") return <StartScreen token={token} book={book} reads={meta?.reads} ai={meta?.madeWithAi} paged={paged} resume={index > 0} pin={pin.current} onStart={() => setView("pages")} onText={() => setView("text")} onJump={(i) => { setIndex(i); setView("pages"); }} />;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col text-ink">
      <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <button type="button" onClick={() => setView("start")} className="h-9 rounded-[10px] px-2 text-sm font-semibold text-muted hover:text-ink">‹ Contents</button>
        <div role="group" aria-label="Reading style" className="flex rounded-[10px] border border-line-strong p-0.5 text-[13px] font-semibold">
          <button type="button" aria-pressed={view === "pages"} onClick={() => setView("pages")} className={`h-8 rounded-[8px] px-3 ${view === "pages" ? "bg-ink text-card" : "text-muted"}`}>Pages</button>
          <button type="button" aria-pressed={view === "text"} onClick={() => setView("text")} className={`h-8 rounded-[8px] px-3 ${view === "text" ? "bg-ink text-card" : "text-muted"}`}>Text</button>
        </div>
      </header>
      {view === "pages" ? <PagesView token={token} book={book} leaves={leaves} index={Math.min(index, leaves.length - 1)} onIndex={setIndex} /> : <TextView token={token} book={book} chapter={Math.min(chapter, book.chapters.length - 1)} onChapter={setChapter} />}
    </main>
  );
}

function StartScreen({ token, book, reads, ai, paged, resume, pin, onStart, onText, onJump }: { token: string; book: PublicBook; reads?: number; ai?: boolean; paged: PagedBook; resume: boolean; pin: string; onStart: () => void; onText: () => void; onJump: (leaf: number) => void }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function pdf() {
    setBusy(true);
    setErr("");
    try {
      await downloadPublicPdf(token, pin, book.title);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "The PDF can't be downloaded.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col gap-5 px-5 py-8 text-ink">
      <div className="flex flex-col items-center gap-4 text-center">
        {book.hasCover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/read/${token}/cover?v=${encodeURIComponent(book.updatedAt)}`} alt={`Cover of ${book.title}`} width={200} height={300} className="h-auto w-[200px] rounded-[3px] border border-line shadow-md" />
        ) : (
          <div className="flex h-[300px] w-[200px] flex-col justify-end rounded-[3px] bg-ink p-4 text-left text-card shadow-md">
            <div className="font-serif text-xl leading-tight">{book.title}</div>
            {book.author && <div className="mt-2 text-xs opacity-80">{book.author}</div>}
          </div>
        )}
        <div>
          <h1 className="m-0 font-serif text-2xl leading-tight">{book.title}</h1>
          {book.subtitle && <p className="m-0 mt-1 text-sm text-muted">{book.subtitle}</p>}
          <p className="m-0 mt-1 text-sm text-muted">{[book.author, `${paged.pages.length} ${paged.pages.length === 1 ? "page" : "pages"}`, readsText(reads)].filter(Boolean).join(" · ")}</p>
          {ai && <p className="m-0 mt-1 text-xs text-muted">Written with AI. Please check any facts that matter to you.</p>}
          {book.locked && <p className="m-0 mt-1 text-xs font-semibold text-muted">Free sample: the first {book.chapters.length} of {book.totalChapters ?? book.chapters.length} chapters</p>}
        </div>
        <div className="flex w-full flex-col gap-2">
          <button type="button" onClick={onStart} className={primary}>{resume ? "Continue reading" : "Start reading"}</button>
          <div className="flex gap-2">
            <button type="button" onClick={onText} className={`${quiet} flex-1`}>Read as text</button>
            {book.allowPdf && <button type="button" onClick={() => void pdf()} disabled={busy} className={`${quiet} flex-1`}>{busy ? "Preparing…" : "Download PDF"}</button>}
          </div>
          {book.locked && <a href={`/buy/${token}`} className={primary}>Buy the full book</a>}
          {err && <p role="alert" className="m-0 text-sm font-semibold">{err}</p>}
        </div>
      </div>

      {paged.starts.length > 0 && (
        <nav aria-label="Contents">
          <h2 className="m-0 mb-1 text-xs font-bold uppercase tracking-wide text-muted">Contents</h2>
          <ul className="m-0 list-none p-0">
            {paged.starts.map((s, i) => (
              <li key={`${s.folio}-${i}`} className="border-b border-line last:border-b-0">
                <button type="button" onClick={() => onJump(1 + paged.contents.length + s.folio - 1)} className="flex w-full items-baseline justify-between gap-3 py-3 text-left text-[15px] hover:text-brand-500">
                  <span>{i + 1}. {s.title}</span>
                  <span className="text-sm text-muted">{s.folio}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <ReviewsBox token={token} pin={pin} />
    </main>
  );
}

function PagesView({ token, book, leaves, index, onIndex }: { token: string; book: PublicBook; leaves: Leaf[]; index: number; onIndex: (i: number) => void }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [vh, setVh] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const read = () => setVh(window.innerHeight);
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  const go = useCallback((d: number) => onIndex(Math.max(0, Math.min(leaves.length - 1, index + d))), [index, leaves.length, onIndex]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go]);

  const scale = width > 0 && vh > 0 ? Math.min(width / PAGE_W, Math.max(120, vh - 170) / PAGE_H, 1.5) : 0;
  const leaf = leaves[index];
  const facts = { title: book.title, subtitle: book.subtitle ?? "", author: book.author ?? "" };

  return (
    <div
      ref={ref}
      className="flex flex-1 flex-col items-center justify-between gap-3 px-2 py-3"
      onTouchStart={(e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; }}
      onTouchEnd={(e) => {
        const s = touch.current;
        touch.current = null;
        const t = e.changedTouches[0];
        if (!s || !t) return;
        const dx = t.clientX - s.x;
        const dy = t.clientY - s.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="flex w-full flex-1 items-center justify-center">
        {scale > 0 && leaf && (leaf.end ? <SampleEnd token={token} book={book} /> : leaf.title
          ? <TitlePage facts={facts} design={book.design} settings={book.settings} scale={scale} />
          : <PageView html={leaf.html ?? ""} folio={leaf.folio} opening={leaf.opening} design={book.design} settings={book.settings} title={book.title} scale={scale} />)}
      </div>
      <div className="w-full max-w-[440px] space-y-2">
        <div className="h-[3px] rounded-full bg-line"><div className="h-[3px] rounded-full bg-ink" style={{ width: `${((index + 1) / Math.max(1, leaves.length)) * 100}%` }} /></div>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => go(-1)} disabled={index === 0} className={`${quiet} h-10 px-4`} aria-label="Previous page">‹ Back</button>
          <span aria-live="polite" className="text-[13px] text-muted">{leaf?.folio ? `Page ${leaf.folio} of ${leaves.filter((l) => l.folio).length}` : leaf?.title ? "Title page" : leaf?.end ? "End of the free sample" : "Contents"}</span>
          <button type="button" onClick={() => go(1)} disabled={index >= leaves.length - 1} className={`${quiet} h-10 px-4`} aria-label="Next page">Next ›</button>
        </div>
      </div>
    </div>
  );
}

/** Shown where a free sample stops. */
function SampleEnd({ token, book }: { token: string; book: PublicBook }) {
  return (
    <div className="mx-auto w-full max-w-[34rem] rounded-[14px] border border-line bg-card p-5 text-center text-ink">
      <p className="m-0 font-serif text-lg">That is the end of the free sample</p>
      <p className="m-0 mt-1 text-sm text-muted">You have read {book.chapters.length} of {book.totalChapters ?? book.chapters.length} chapters. Buy the book to read the rest and keep a PDF.</p>
      <a href={`/buy/${token}`} className={`${primary} mt-4`}>Buy the full book</a>
    </div>
  );
}

const SIZES = [16, 18, 20, 22, 25, 28];

function TextView({ token, book, chapter, onChapter }: { token: string; book: PublicBook; chapter: number; onChapter: (c: number) => void }) {
  const [size, setSize] = useState(1);
  const top = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const n = Number(remembered("rzbook-size"));
    if (Number.isInteger(n) && n >= 0 && n < SIZES.length) setSize(n);
  }, []);
  const pick = (n: number) => {
    const v = Math.max(0, Math.min(SIZES.length - 1, n));
    setSize(v);
    remember("rzbook-size", String(v));
  };
  const ch = book.chapters[chapter];
  const move = (c: number) => {
    onChapter(c);
    top.current?.scrollIntoView({ block: "start" });
  };
  if (!ch) return <p className="m-6 text-sm text-muted">This book has no text yet.</p>;
  return (
    <div className="flex flex-1 flex-col">
      <div ref={top} className="flex items-center justify-between gap-2 px-3 py-2">
        <label className="sr-only" htmlFor="chap">Chapter</label>
        <select id="chap" value={chapter} onChange={(e) => move(Number(e.target.value))} className="h-9 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-card px-2 text-[13px] text-ink">
          {book.chapters.map((c, i) => <option key={c.id} value={i}>{i + 1}. {c.title || `Chapter ${i + 1}`}</option>)}
        </select>
        <div className="flex items-center gap-1" role="group" aria-label="Text size">
          <button type="button" onClick={() => pick(size - 1)} aria-label="Smaller text" className="h-9 w-9 rounded-[10px] border border-line-strong text-[13px] font-bold">A−</button>
          <button type="button" onClick={() => pick(size + 1)} aria-label="Larger text" className="h-9 w-9 rounded-[10px] border border-line-strong text-[17px] font-bold">A+</button>
        </div>
      </div>
      <article className="mx-auto w-full max-w-[34rem] flex-1 px-5 pb-6 pt-3" style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: SIZES[size], lineHeight: 1.7 }}>
        <h1 className="m-0 mb-4 font-normal" style={{ fontSize: SIZES[size] * 1.35, lineHeight: 1.25 }}>{ch.title || `Chapter ${chapter + 1}`}</h1>
        {paragraphsOf(ch.body, book.design === "poetry").map((p, i) => book.design !== "poetry" && /^#{1,3}\s+\S/.test(p) ? <h2 key={i} className="m-0 mb-[0.5em] mt-[1.1em] font-bold" style={{ fontSize: "1.08em", lineHeight: 1.3 }}>{p.replace(/^#{1,3}\s+/, "")}</h2> : /^_{3,}$/.test(p) ? <div key={i} aria-hidden="true" className="mb-[0.9em]">{[0, 1, 2, 3, 4].map((n) => <div key={n} className="h-8 border-b border-current opacity-25" />)}</div> : book.design === "poetry" && !p.startsWith("> ") ? <p key={i} className="m-0 mb-[1.2em] whitespace-pre-line text-center">{p}</p> : p.startsWith("> ") ? <blockquote key={i} className="m-0 mb-[0.9em] border-l-2 border-current pl-4 italic opacity-90">{p.slice(2)}</blockquote> : <p key={i} className="m-0 mb-[0.9em]">{p}</p>)}
      </article>
      {book.locked && chapter >= book.chapters.length - 1 && <div className="px-4 pb-4"><SampleEnd token={token} book={book} /></div>}
      <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-3">
        <button type="button" onClick={() => move(chapter - 1)} disabled={chapter === 0} className={`${quiet} h-10 px-4`}>‹ Previous</button>
        <span className="text-[13px] text-muted">{chapter + 1} of {book.chapters.length}</span>
        <button type="button" onClick={() => move(chapter + 1)} disabled={chapter >= book.chapters.length - 1} className={`${quiet} h-10 px-4`}>Next ›</button>
      </div>
    </div>
  );
}
