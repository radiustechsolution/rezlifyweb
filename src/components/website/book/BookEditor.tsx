"use client";

import { PayWaiting } from "@/components/PayWaiting";
import { usePayPopup } from "@/lib/pay-popup";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useSessionStatus } from "@/lib/session";
import { DEFAULT_COVER, type CoverSpec } from "@/lib/book-cover";
import { ACCENTS, BOOK_DESIGNS, SIZE_LABELS, newChapter, splitIntoChapters, tidyText, type BookChapter, type BookSettings, type DesignKey } from "@/lib/book-pages";
import { arrangeText, type ArrangedChapter } from "@/lib/book-arrange";
import { acceptTidy, checkBookPayment, coverOf, discardTidy, fetchBook, fetchTidy, persistCover, retryTranscript, saveBook, startPublish, startTidy, type BookBack, type BookPatch, type SermonBook, type TidyDraft } from "@/lib/sermon-books";
import { BuilderLoading } from "../builder/BuilderLoading";
import { CoverEditor } from "./CoverEditor";
import { BackCover } from "./BackCover";
import { BookPreview, DesignThumb, useCoverFonts, useWidth } from "./BookPreview";
import { PrintPictures } from "./PrintPictures";
import { ShareBox } from "./ShareBox";
import { SellBox } from "./SellBox";
import { TidyReview } from "./TidyReview";
import { WritePlan } from "./WritePlan";
import { fetchWaiting, retryWriteBook, startWriteBook, startWritePlan, type WritePlan as WritePlanData, type WriteChoices } from "@/lib/book-writing";
import { replanIdeaBook } from "@/lib/book-ideas";
import { BackLook } from "./BackLook";
import { BackLayoutPicker } from "./BackLayouts";
import { BookFrame, fieldClass, gradientButton, smallButton } from "./BookFrame";
import { FormatBar } from "./FormatBar";
import { ChapterAi } from "./ChapterAi";

const FROM_RECORDING = "This text was written from your recording. Read it through and fix any names, numbers or quotes before you publish.";

type Tab = "write" | "pages" | "cover" | "back" | "preview";
const TABS: [Tab, string][] = [["write", "Write"], ["pages", "Pages"], ["cover", "Cover"], ["back", "Back cover"], ["preview", "Preview"]];
type Edit = Omit<Partial<SermonBook>, "settings"> & { settings?: Partial<BookSettings> };
type Status = "saved" | "saving" | "pending" | "failed";

const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

/** One book: write it, choose its page design, make its cover, and look at the pages. Everything saves by itself. */
export function BookEditor({ id }: { id: number }) {
  const session = useSessionStatus();
  const [book, setBook] = useState<SermonBook | null>(null);
  const [cover, setCover] = useState<CoverSpec>(DEFAULT_COVER);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("write");
  const [status, setStatus] = useState<Status>("saved");
  const [active, setActive] = useState(0);
  const [pasting, setPasting] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [pasted, setPasted] = useState("");
  const [arranging, setArranging] = useState(false);
  const [arranged, setArranged] = useState<ArrangedChapter[] | null>(null);
  const [arrangeLine, setArrangeLine] = useState("");
  const [offer, setOffer] = useState(false);
  const [paying, setPaying] = useState(false);
  const [notice, setNotice] = useState("");
  const [waiting, setWaiting] = useState<string | null>(null);
  const [writeMyself, setWriteMyself] = useState(false);
  const [tidyOpen, setTidyOpen] = useState(false);
  const [strength, setStrength] = useState<"light" | "full">("full");
  const [scripture, setScripture] = useState(false);
  const [quotes, setQuotes] = useState(true);
  const [draft, setDraft] = useState<TidyDraft | null>(null);
  const [plan, setPlan] = useState<WritePlanData | null>(null);
  const [writing, setWriting] = useState(false);
  const [tidyBusy, setTidyBusy] = useState(false);
  const pending = useRef<BookPatch>({});
  const coverDirty = useRef(false);
  const coverRef = useRef(cover);
  const timer = useRef<number | null>(null);
  const coverTimer = useRef<number | null>(null);
  const chain = useRef<Promise<void>>(Promise.resolve());
  useCoverFonts();

  useEffect(() => {
    if (session !== "authenticated") return;
    let live = true;
    fetchBook(id)
      .then((b) => {
        if (!live) return;
        setBook(b);
        const c = coverOf(b);
        setCover(c);
        coverRef.current = c;
        if (b.chapters.length === 0) setPasting(true);
        if (b.transcript?.status === "ready" && b.chapters.length === 1 && b.chapters[0].title === "Transcript") setNotice(FROM_RECORDING);
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : "This book could not be opened."));
    return () => { live = false; };
  }, [session, id]);

  /** Sends whatever is waiting, one request at a time. */
  const flush = useCallback(() => {
    chain.current = chain.current.then(async () => {
      const patch = pending.current;
      const sendCover = coverDirty.current;
      if (Object.keys(patch).length === 0 && !sendCover) { setStatus((s) => (s === "pending" ? "saved" : s)); return; }
      pending.current = {};
      coverDirty.current = false;
      setStatus("saving");
      try {
        if (Object.keys(patch).length > 0) await saveBook(id, patch);
        if (sendCover) {
          const { swapped } = await persistCover(id, coverRef.current);
          if (swapped.size > 0) {
            // The pictures now live on the server: point the screen at them, unless the person already changed them again.
            setCover((c) => {
              const next: CoverSpec = JSON.parse(JSON.stringify(c));
              for (const pic of [next.photo, next.photo?.alt, next.background]) if (pic && swapped.has(pic.src)) pic.src = swapped.get(pic.src)!;
              coverRef.current = next;
              return next;
            });
          }
        }
        setStatus(Object.keys(pending.current).length > 0 || coverDirty.current ? "pending" : "saved");
        setError("");
      } catch (e) {
        pending.current = { ...patch, ...pending.current };
        if (sendCover) coverDirty.current = true;
        setStatus("failed");
        setError(e instanceof Error ? e.message : "Your changes could not be saved.");
        timer.current = window.setTimeout(flush, 8000);
      }
    });
  }, [id]);

  const queue = useCallback((patch: BookPatch, wait = 900) => {
    const merged = { ...pending.current, ...patch };
    if (patch.settings) merged.settings = { ...(pending.current.settings ?? {}), ...patch.settings };
    pending.current = merged;
    setStatus("pending");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, wait);
  }, [flush]);

  const edit = useCallback((patch: Edit) => {
    setBook((b) => (b ? ({ ...b, ...patch, settings: patch.settings ? { ...b.settings, ...patch.settings } : b.settings } as SermonBook) : b));
    queue(patch as BookPatch, "chapters" in patch ? 1200 : 900);
  }, [queue]);

  function changeCover(next: CoverSpec) {
    setCover(next);
    coverRef.current = next;
    coverDirty.current = true;
    setStatus("pending");
    if (coverTimer.current) window.clearTimeout(coverTimer.current);
    coverTimer.current = window.setTimeout(flush, 1800);
  }

  const settle = useCallback(async () => {
    if (timer.current) window.clearTimeout(timer.current);
    if (coverTimer.current) window.clearTimeout(coverTimer.current);
    flush();
    await chain.current;
  }, [flush]);

  // Back from paying (the address carries ?paid=BK-...): confirm it with Paystack.
  const bookLoaded = book !== null;
  useEffect(() => {
    if (!bookLoaded) return;
    const reference = new URLSearchParams(window.location.search).get("paid");
    if (!reference || !/^BK-[A-Z0-9]{12}$/.test(reference)) return;
    let live = true;
    const done = (b: SermonBook) => {
      window.history.replaceState(null, "", window.location.pathname);
      setBook((now) => (now ? { ...now, paid: b.paid } : now));
      setWaiting(null);
      setTab("preview");
      setNotice("Your book is published. You can download the PDF below.");
    };
    checkBookPayment(reference)
      .then((r) => {
        if (!live) return;
        if (r.paid && r.book) done(r.book);
        else setWaiting(reference);
      })
      .catch(() => live && setWaiting(reference));
    return () => { live = false; };
  }, [bookLoaded]);

  async function recheck() {
    if (!waiting) return;
    try {
      const r = await checkBookPayment(waiting);
      if (r.paid && r.book) {
        window.history.replaceState(null, "", window.location.pathname);
        setBook((now) => (now ? { ...now, paid: true } : now));
        setWaiting(null);
        setTab("preview");
        setNotice("Your book is published. You can download the PDF below.");
      } else {
        setNotice("The payment has not come through yet. If you paid, wait a minute and check again.");
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "The payment could not be checked.");
    }
  }

  const popup = usePayPopup();

  async function pay() {
    setPaying(true);
    popup.clear();
    setError("");
    try {
      await settle();
      const started = await startPublish(id);
      await popup.pay(started.url, `${window.location.pathname}?paid=${started.reference}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The payment could not be started.");
    } finally {
      setPaying(false);
    }
  }

  // A book started from a recording: while the text is being made, ask how far it has got.
  const transcribing = book?.transcript?.status === "working";
  useEffect(() => {
    if (!transcribing) return;
    let live = true;
    const t = window.setInterval(() => {
      fetchBook(id)
        .then((b) => {
          if (!live) return;
          setBook(b);
          if (b.transcript?.status === "ready") {
            setActive(0);
            setPasting(false);
            setTab("write");
            setNotice(FROM_RECORDING);
          }
        })
        .catch(() => undefined);
    }, 4000);
    return () => { live = false; window.clearInterval(t); };
  }, [transcribing, id]);

  // While the AI tidy works, ask how far it has got; when it is ready, fetch the tidied version for review.
  const tidyStatus = book?.tidy?.status;
  useEffect(() => {
    if (tidyStatus !== "working") return;
    let live = true;
    const t = window.setInterval(() => {
      fetchBook(id).then((b) => live && setBook(b)).catch(() => undefined);
    }, 4000);
    return () => { live = false; window.clearInterval(t); };
  }, [tidyStatus, id]);

  useEffect(() => {
    if (tidyStatus !== "ready") { setDraft(null); setPlan(null); return; }
    let live = true;
    fetchWaiting(id).then((w) => { if (!live) return; if ("plan" in w) { setPlan(w.plan); setDraft(null); } else { setPlan(null); setDraft(w.draft); } }).catch((e) => live && setError(e instanceof Error ? e.message : "The tidied text could not be opened."));
    return () => { live = false; };
  }, [tidyStatus, id]);

  async function beginTidy() {
    setError("");
    setTidyBusy(true);
    try {
      await settle();
      setBook(await startTidy(id, strength, { scripture: scripture && book?.settings?.kind === "sermon", quotes }));
      setTidyOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The tidy could not be started.");
    } finally {
      setTidyBusy(false);
    }
  }

  async function beginWrite() {
    setError("");
    setTidyBusy(true);
    try {
      await settle();
      setWriting(true);
      setBook(await startWritePlan(id));
      setTidyOpen(false);
    } catch (e) {
      setWriting(false);
      setError(e instanceof Error ? e.message : "The book could not be started.");
    } finally {
      setTidyBusy(false);
    }
  }

  /** A book started from an idea has no text to tidy: planning again means asking the AI for a new plan. */
  async function replan() {
    setError("");
    setTidyBusy(true);
    try {
      setPlan(null);
      setBook(await replanIdeaBook(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The book could not be planned again.");
    } finally {
      setTidyBusy(false);
    }
  }

  async function writeBook(choices: WriteChoices) {
    setError("");
    setTidyBusy(true);
    try {
      setWriting(true);
      setBook(await startWriteBook(id, choices));
      setPlan(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The book could not be written.");
    } finally {
      setTidyBusy(false);
    }
  }

  /** After a failure while writing a book: carry on, keeping the chapters already written. */
  async function retryWrite() {
    setError("");
    setTidyBusy(true);
    try {
      setWriting(true);
      setBook(await retryWriteBook(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The book could not be carried on.");
    } finally {
      setTidyBusy(false);
    }
  }

  async function useTidy() {
    setError("");
    setTidyBusy(true);
    try {
      const b = await acceptTidy(id);
      setBook(b);
      setActive(0);
      setPasting(false);
      setTab("write");
      setNotice("Your tidied text is in the book. Check the places marked ⟦ ⟧, and the names and Bible verses.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The tidied text could not be used.");
    } finally {
      setTidyBusy(false);
    }
  }

  async function keepMine() {
    setError("");
    setTidyBusy(true);
    try {
      setBook(await discardTidy(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "That could not be done.");
    } finally {
      setTidyBusy(false);
    }
  }

  function clearMarks() {
    const list = book!.chapters.map((c) => ({ ...c, body: c.body.replace(/⟦([^⟧]*)⟧/gu, "$1") }));
    edit({ chapters: list });
  }

  async function tryAgain() {
    setError("");
    try {
      setBook(await retryTranscript(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "That could not be started.");
    }
  }

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (Object.keys(pending.current).length > 0 || coverDirty.current) { e.preventDefault(); e.returnValue = ""; }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  if (error && !book) {
    return (
      <BookFrame title="Book" backHref="/account/website/books" backLabel="Back to books" next={`/account/website/books/${id}`}>
        <div className="rounded-[18px] border border-line bg-card p-6 text-sm shadow-card">{error}</div>
      </BookFrame>
    );
  }
  if (!book) return session === "authenticated" ? <BuilderLoading /> : <BookFrame title="Book" backHref="/account/website/books" backLabel="Back to books" next={`/account/website/books/${id}`}>{null}</BookFrame>;

  if (book.transcript?.status === "working" || (book.transcript?.status === "failed" && !writeMyself)) {
    const failed = book.transcript.status === "failed";
    return (
      <BookFrame title={book.title} sub="From a recording" backHref="/account/website/books" backLabel="Back to books" next={`/account/website/books/${id}`}>
        <div className="mx-auto w-full max-w-lg space-y-4 rounded-[18px] border border-line bg-card p-6 text-center shadow-card">
          {failed ? (
            <>
              <h2 className="m-0 text-[17px] font-extrabold">The recording could not be turned into text</h2>
              <p role="alert" className="m-0 text-sm text-muted">{book.transcript.error ?? "Something went wrong."}</p>
              {error && <p role="alert" className="m-0 text-sm font-semibold">{error}</p>}
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => void tryAgain()} className={gradientButton}>Try again</button>
                <button type="button" onClick={() => { setWriteMyself(true); setPasting(true); }} className={smallButton}>Paste the text myself</button>
              </div>
            </>
          ) : (
            <>
              <h2 className="m-0 text-[17px] font-extrabold">Turning your recording into text</h2>
              <p className="m-0 text-sm text-muted">This takes a few minutes for a long recording. You can leave this page and come back, and it keeps going.</p>
              <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={book.transcript.progress} className="h-2 overflow-hidden rounded-full bg-sand">
                <div className="h-2 rounded-full bg-brand-500 transition-all" style={{ width: `${Math.max(4, book.transcript.progress)}%` }} />
              </div>
              <p className="m-0 text-[13px] text-muted">{book.transcript.progress}% done</p>
            </>
          )}
        </div>
      </BookFrame>
    );
  }

  if (book.tidy?.status === "ready" && plan) {
    return (
      <BookFrame title={book.title} sub="Write it as a book" backHref="/account/website/books" backLabel="Back to books" next={`/account/website/books/${id}`}>
        <div className="min-h-0 flex-1 overflow-y-auto rounded-[18px] border border-line bg-card p-4 shadow-card sm:p-6">
          <WritePlan plan={plan} busy={tidyBusy} error={error} onWrite={(c) => void writeBook(c)} onCancel={() => void keepMine()} fromIdea={!!book.fromIdea} onReplan={() => void replan()} />
        </div>
      </BookFrame>
    );
  }
  if (book.tidy?.status === "working" || (book.tidy?.status === "ready" && !draft) || book.tidy?.status === "failed") {
    const failed = book.tidy.status === "failed";
    return (
      <BookFrame title={book.title} sub="Tidy with AI" backHref="/account/website/books" backLabel="Back to books" next={`/account/website/books/${id}`}>
        <div className="mx-auto w-full max-w-lg space-y-4 rounded-[18px] border border-line bg-card p-6 text-center shadow-card">
          {failed ? (
            <>
              <h2 className="m-0 text-[17px] font-extrabold">{book.tidy.mode === "writing" ? "The book could not be finished" : book.fromIdea ? "The book could not be planned" : "The text could not be tidied"}</h2>
              <p role="alert" className="m-0 text-sm text-muted">{book.tidy.error ?? "Something went wrong."}{book.fromIdea ? "" : " Your own text is safe and unchanged."}</p>
              {error && <p role="alert" className="m-0 text-sm font-semibold">{error}</p>}
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" disabled={tidyBusy} onClick={() => void (book.tidy?.mode === "writing" ? retryWrite() : book.fromIdea ? replan() : beginTidy())} className={gradientButton}>{book.tidy.mode === "writing" ? "Carry on writing" : "Try again"}</button>
                <button type="button" disabled={tidyBusy} onClick={() => void keepMine()} className={smallButton}>Keep my text</button>
              </div>
            </>
          ) : book.tidy.status === "ready" ? (
            <>
              <h2 className="m-0 text-[17px] font-extrabold">Opening your tidied text</h2>
              {error && <p role="alert" className="m-0 text-sm font-semibold">{error}</p>}
            </>
          ) : (
            <>
              <h2 className="m-0 text-[17px] font-extrabold">{book.tidy.mode === "writing" || writing ? "Writing your book" : book.tidy.mode === "planning" ? "Planning your book" : "Tidying your text"}</h2>
              {(book.tidy.mode === "writing" || writing) && <p className="m-0 mb-2 text-sm font-semibold">{book.tidy.chapters ? `${book.tidy.chapters} chapters, written one at a time.` : "Writing one chapter at a time."} A full book can take 10 minutes or more.</p>}
              <p className="m-0 text-sm text-muted">This takes a few minutes for a long recording. You can leave this page and come back, and it keeps going. Your own text is not touched until you choose.</p>
              <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={book.tidy.progress} className="h-2 overflow-hidden rounded-full bg-sand">
                <div className="h-2 rounded-full bg-brand-500 transition-all" style={{ width: `${Math.max(4, book.tidy.progress)}%` }} />
              </div>
              <p className="m-0 text-[13px] text-muted">{book.tidy.progress}% done</p>
            </>
          )}
        </div>
      </BookFrame>
    );
  }
  if (book.tidy?.status === "ready" && draft) {
    return (
      <BookFrame title={book.title} sub="Tidy with AI" backHref="/account/website/books" backLabel="Back to books" next={`/account/website/books/${id}`}>
        <div className="min-h-0 flex-1 overflow-y-auto rounded-[18px] border border-line bg-card p-4 shadow-card sm:p-6">
          <TidyReview draft={draft} busy={tidyBusy} error={error} onUse={() => void useTidy()} onKeep={() => void keepMine()} />
        </div>
      </BookFrame>
    );
  }

  const chapters = book.chapters;
  const wordTotal = chapters.reduce((n, c) => n + words(c.body), 0);
  const marks = chapters.reduce((n, c) => n + (c.body.match(/⟦[^⟧]*⟧/gu)?.length ?? 0), 0);
  const cur = chapters[Math.min(active, Math.max(0, chapters.length - 1))];
  const curIndex = cur ? chapters.indexOf(cur) : -1;
  const setChapters = (list: BookChapter[]) => edit({ chapters: list });
  const patchChapter = (p: Partial<BookChapter>) => cur && setChapters(chapters.map((c) => (c === cur ? { ...c, ...p } : c)));

  function move(by: -1 | 1) {
    const to = curIndex + by;
    if (to < 0 || to >= chapters.length) return;
    const list = [...chapters];
    [list[curIndex], list[to]] = [list[to], list[curIndex]];
    setChapters(list);
    setActive(to);
  }

  async function arrangeWithAi() {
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
    const parts = splitIntoChapters(pasted, book!.title);
    if (parts.length === 0) return;
    const list = replace ? parts : [...chapters, ...parts];
    setChapters(list);
    setActive(replace ? 0 : chapters.length);
    setPasted("");
    setPasting(false);
  }

  const statusText = status === "saving" ? "Saving…" : status === "pending" ? "Unsaved changes" : status === "failed" ? "Not saved. Trying again…" : "Saved";

  return (
    <BookFrame
      title={book.title}
      sub={statusText}
      backHref="/account/website/books"
      backLabel="Back to books"
      next={`/account/website/books/${id}`}
      right={book.paid
        ? <span className="inline-flex h-10 items-center rounded-[12px] border border-line-strong px-3 text-[13px] font-bold text-brand-500">Published</span>
        : <button type="button" onClick={() => setOffer((o) => !o)} className="inline-flex h-10 items-center justify-center rounded-[12px] bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-sm font-bold text-white shadow-sm hover:opacity-90">Publish · ₦{book.price.toLocaleString()}</button>}
    >
      <div role="tablist" aria-label="Book sections" className="flex shrink-0 gap-1 overflow-x-auto rounded-[14px] border border-line bg-card p-1 shadow-card">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={cn("h-9 shrink-0 rounded-[10px] px-4 text-[14px] font-bold", tab === key ? "bg-brand-500/10 text-brand-500" : "text-muted hover:bg-sand")}>{label}</button>
        ))}
      </div>
      {error && <p role="alert" className="m-0 shrink-0 rounded-[12px] border border-line bg-card px-4 py-2 text-sm font-semibold">{error}</p>}
      {notice && <p role="status" className="m-0 shrink-0 rounded-[12px] border border-line bg-card px-4 py-2 text-sm font-semibold">{notice}</p>}
      {waiting && !book.paid && (
        <div className="flex shrink-0 flex-wrap items-center gap-3 rounded-[12px] border border-line bg-card px-4 py-2.5 text-sm">
          <span className="font-semibold">Waiting for your payment to be confirmed.</span>
          <button type="button" onClick={() => void recheck()} className={smallButton}>Check again</button>
        </div>
      )}
      {popup.waiting && !book.paid && <div className="shrink-0"><PayWaiting popup={popup} /></div>}
      {offer && !book.paid && !popup.waiting && (
        <div className="shrink-0 space-y-3 rounded-[14px] border border-line bg-card p-4 shadow-card">
          <h2 className="m-0 text-[15px] font-extrabold">Publish this book for ₦{book.price.toLocaleString()}</h2>
          <p className="m-0 text-[13px] text-muted">You pay once, for this book, on Paystack. Publishing unlocks the print-ready PDF with your cover, and you can keep editing the book afterwards. The PDF always shows your latest version. It also gives you a share link that opens a reader on any phone, with an optional PIN. A Books section for your website is planned next.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void pay()} disabled={paying || wordTotal < 1} className="inline-flex h-10 items-center justify-center rounded-[12px] bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-50">{paying ? "Opening Paystack…" : `Pay ₦${book.price.toLocaleString()} with Paystack`}</button>
            <button type="button" onClick={() => setOffer(false)} className={smallButton}>Not now</button>
          </div>
          {wordTotal < 1 && <p className="m-0 text-[13px] font-semibold">Add your text first.</p>}
          {marks > 0 && <p className="m-0 text-[13px] font-semibold">{marks === 1 ? "One place in your text is" : `${marks} places in your text are`} still marked ⟦ ⟧ for you to check. They would print with the marks.</p>}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto rounded-[18px] border border-line bg-card p-4 shadow-card sm:p-6">
        <div className="mx-auto max-w-5xl">
          {tab === "write" && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-[12px] text-muted">Title
                  <input aria-label="Book title" className={cn(fieldClass, "mt-0.5 text-ink")} value={book.title} maxLength={160} onChange={(e) => edit({ title: e.target.value })} />
                </label>
                <label className="block text-[12px] text-muted">Subtitle
                  <input aria-label="Book subtitle" className={cn(fieldClass, "mt-0.5 text-ink")} value={book.subtitle ?? ""} maxLength={200} onChange={(e) => edit({ subtitle: e.target.value })} />
                </label>
                <label className="block text-[12px] text-muted">Author
                  <input aria-label="Book author" className={cn(fieldClass, "mt-0.5 text-ink")} value={book.author ?? ""} maxLength={100} onChange={(e) => edit({ author: e.target.value })} />
                </label>
              </div>

              {marks > 0 && (
                <div role="status" className="flex flex-wrap items-center gap-3 rounded-[12px] border border-line bg-sand px-4 py-2.5 text-[13px]">
                  <span className="min-w-0 flex-1">{marks === 1 ? "One place is" : `${marks} places are`} marked ⟦ like this ⟧ because the recording was hard to hear. Read {marks === 1 ? "it" : "them"} and fix the words. </span>
                  <button type="button" onClick={clearMarks} className={smallButton}>Clear all marks</button>
                </div>
              )}

              {tidyOpen && !pasting && (
                <div className="space-y-3 rounded-[14px] border border-line p-4">
                  <h2 className="m-0 text-[15px] font-extrabold">Tidy with AI</h2>
                  <p className="m-0 text-[13px] text-muted">The AI removes the fillers and repeats, joins broken sentences, fixes punctuation, splits the text into named chapters, marks the lines worth quoting, and suggests a title and a back-cover blurb. Everything stays in the author's own voice, and it adds no ideas of its own. Nothing in your book changes until you have looked at the result and chosen to use it. The text is sent to an AI service to do this.</p>
                  <div role="radiogroup" aria-label="How much to tidy" className="grid gap-2 sm:grid-cols-2">
                    {([["full", "Full", "Also removes calls to the audience such as \"Are you following me?\". Best for a recording."], ["light", "Light", "Fillers and repeats only. Keeps everything the speaker asked the room."]] as const).map(([k, label, note]) => (
                      <button key={k} type="button" role="radio" aria-checked={strength === k} onClick={() => setStrength(k)} className={cn("rounded-[12px] border-2 p-3 text-left", strength === k ? "border-brand-500 bg-brand-500/10" : "border-line hover:bg-sand")}>
                        <span className="block text-[14px] font-bold">{label}</span>
                        <span className="block text-[12px] text-muted">{note}</span>
                      </button>
                    ))}
                  </div>
                  <label className="block text-[13px]"><span className="font-bold">What kind of book is this?</span>
                    <select className="mt-1 block h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] text-ink" value={book.settings.kind ?? "general"} onChange={(e) => edit({ settings: { kind: e.target.value as NonNullable<SermonBook["settings"]["kind"]> } })}>
                      <option value="general">General (a talk, speech, interview or story)</option>
                      <option value="memoir">Life story or memoir</option>
                      <option value="teaching">Teaching, business or self-help</option>
                      <option value="sermon">Sermon or Christian teaching</option>
                    </select>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-line p-3 text-[13px]">
                    <input type="checkbox" className="mt-0.5 size-4" checked={quotes} onChange={(e) => setQuotes(e.target.checked)} />
                    <span>
                      <span className="block font-bold">Mark the lines worth quoting</span>
                      <span className="block text-muted">Up to two short, memorable lines in each part are set apart as quotes. Each one is copied word for word from your text, never made up.</span>
                    </span>
                  </label>
                  {book.settings.kind === "sermon" && (
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-line p-3 text-[13px]">
                      <input type="checkbox" className="mt-0.5 size-4" checked={scripture} onChange={(e) => setScripture(e.target.checked)} />
                      <span>
                        <span className="block font-bold">Put in the Bible passages the preacher opens</span>
                        <span className="block text-muted">When the preacher says "open Genesis 1:1" and reads it, the King James text goes in with its reference, and the talk around it is tightened. Their points all stay.</span>
                      </span>
                    </label>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={tidyBusy} onClick={() => void beginTidy()} className={gradientButton}>{tidyBusy ? "Starting…" : "Start tidying"}</button>
                    <button type="button" onClick={() => setTidyOpen(false)} className={smallButton}>Not now</button>
                  </div>
                </div>
              )}

              {pasting && (
                <div className="space-y-2.5 rounded-[14px] border border-line p-4">
                  <h2 className="m-0 text-[15px] font-extrabold">Paste your text</h2>
                  <p className="m-0 text-[13px] text-muted">Paste your whole book, or just a chapter. Then choose how it is split into chapters.</p>
                  <textarea aria-label="Book text" value={pasted} onChange={(e) => { setPasted(e.target.value); setArranged(null); setArrangeLine(""); }} rows={9} placeholder="Paste or type here" className="w-full rounded-[10px] border border-line-strong bg-card p-3 text-[14px] leading-relaxed focus:border-ink/40 focus:outline-none" />
                  {arranged ? (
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
                      <button type="button" disabled={!pasted.trim() || arranging} onClick={() => void arrangeWithAi()} className="rounded-[12px] border border-line-strong bg-card p-3 text-left hover:border-ink/40 disabled:opacity-40">
                        <span className="block text-[14px] font-extrabold text-ink">{arranging ? "Reading your text…" : "Arrange it for me"}</span>
                        <span className="mt-0.5 block text-[12.5px] text-muted">The AI finds the chapters and gives each one a title. Your words stay exactly as you wrote them.</span>
                      </button>
                      <button type="button" disabled={!pasted.trim() || arranging} onClick={() => addPasted(false)} className="rounded-[12px] border border-line-strong bg-card p-3 text-left hover:border-ink/40 disabled:opacity-40">
                        <span className="block text-[14px] font-extrabold text-ink">I&apos;ll arrange it myself</span>
                        <span className="mt-0.5 block text-[12.5px] text-muted">Chapters start at lines like &quot;Chapter 1&quot; or &quot;# Heading&quot;. {chapters.length ? "They are added after your chapters. " : ""}You can split and edit them after.</span>
                      </button>
                    </div>
                  )}
                  {arrangeLine && <p role="status" className="m-0 text-[13px] font-semibold text-ink">{arrangeLine}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    {chapters.length > 0 && !arranged && <button type="button" disabled={!pasted.trim() || arranging} onClick={() => addPasted(true)} className={smallButton}>Replace everything with my own split</button>}
                    <button type="button" onClick={() => { setPasting(false); setPasted(""); setArranged(null); setArrangeLine(""); }} className={smallButton}>Cancel</button>
                    <span className="text-[12px] text-muted">{words(pasted).toLocaleString()} words</span>
                  </div>
                </div>
              )}

              {!pasting && (
                <div className="grid gap-4 md:grid-cols-[230px_1fr]">
                  <div className="space-y-2">
                    <ul className="m-0 flex list-none gap-1.5 overflow-x-auto p-0 md:flex-col md:overflow-visible" aria-label="Chapters">
                      {chapters.map((c, i) => (
                        <li key={c.id} className="shrink-0 md:shrink">
                          <button type="button" onClick={() => setActive(i)} aria-current={i === curIndex ? "true" : undefined} className={cn("w-44 truncate rounded-[10px] border px-3 py-2 text-left text-[13px] font-semibold md:w-full", i === curIndex ? "border-brand-500 bg-brand-500/10 text-brand-500" : "border-line-strong text-ink hover:bg-sand")}>
                            <span className="mr-1.5 text-muted">{i + 1}</span>{c.title || "Untitled chapter"}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => { setChapters([...chapters, newChapter()]); setActive(chapters.length); }} className={smallButton}>Add chapter</button>
                      <button type="button" onClick={() => setPasting(true)} className={smallButton}>Paste text</button>
                      {wordTotal >= 150 && <button type="button" disabled={tidyBusy} onClick={() => void beginWrite()} title="The AI reads your text and writes it as a book with chapters" className={smallButton}>Write as a book</button>}
                    </div>
                  </div>

                  {cur ? (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-end gap-2">
                        <label className="block min-w-0 flex-1 text-[12px] text-muted">Chapter title
                          <input aria-label="Chapter title" className={cn(fieldClass, "mt-0.5 text-ink")} value={cur.title} maxLength={160} onChange={(e) => patchChapter({ title: e.target.value })} placeholder="Walking in grace" />
                        </label>
                        <button type="button" onClick={() => move(-1)} disabled={curIndex === 0} className={smallButton} aria-label="Move chapter up">Up</button>
                        <button type="button" onClick={() => move(1)} disabled={curIndex === chapters.length - 1} className={smallButton} aria-label="Move chapter down">Down</button>
                        <button type="button" className={smallButton} onClick={() => { if (window.confirm(`Delete "${cur.title || "this chapter"}"?`)) { setChapters(chapters.filter((c) => c !== cur)); setActive(Math.max(0, curIndex - 1)); } }}>Delete</button>
                      </div>
                      <ChapterAi key={cur.id} chapters={chapters} index={curIndex} bookTitle={book.title} onUse={(body) => patchChapter({ body })} />
                      <FormatBar body={cur.body} textareaRef={bodyRef} onChange={(body) => patchChapter({ body })} />
                      <textarea ref={bodyRef} aria-label="Chapter text" value={cur.body} onChange={(e) => patchChapter({ body: e.target.value })} onBlur={() => patchChapter({ body: tidyText(cur.body) })} rows={18} placeholder="Write or paste this chapter. A blank line starts a new paragraph." className="min-h-[50vh] w-full rounded-[10px] border border-line-strong bg-card p-3 text-[15px] leading-relaxed focus:border-ink/40 focus:outline-none" />
                      <p className="m-0 text-[12px] text-muted">{words(cur.body).toLocaleString()} words in this chapter · {wordTotal.toLocaleString()} in the book</p>
                    </div>
                  ) : (
                    <div className="rounded-[14px] border border-dashed border-line-strong p-8 text-center text-sm text-muted">No chapters yet. Paste your text or add a chapter.</div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === "pages" && <PagesTab book={book} edit={edit} />}

          {tab === "cover" && <CoverEditor value={cover} onChange={changeCover} />}

          {tab === "back" && (
            <div className="grid gap-6 md:grid-cols-[1fr_300px]">
              <div className="space-y-3">
                <BackLayoutPicker cover={cover} back={book.back} onPick={(layout) => edit({ back: { ...book.back, layout } })} />
                <BackLook cover={cover} back={book.back} onChange={(patch) => edit({ back: { ...book.back, ...patch } })} />
                <BackField label="About this book" hint="Two or three sentences that make someone want to read it." value={book.back.blurb} max={700} area onChange={(v) => edit({ back: { ...book.back, blurb: v } })} />
                <BackField label="About the author" hint="A short bio." value={book.back.bio} max={700} area onChange={(v) => edit({ back: { ...book.back, bio: v } })} />
                <BackField label={book.settings.kind === "sermon" ? "Church or ministry" : "Publisher or organisation (optional)"} value={book.back.church} max={120} onChange={(v) => edit({ back: { ...book.back, church: v } })} />
                <BackField label="Website or contact" hint="Shown at the bottom of the back cover." value={book.back.link} max={200} onChange={(v) => edit({ back: { ...book.back, link: v } })} />
                <BackField label="Quote from a review or endorsement" hint="Shown large in the Quote first design." value={book.back.quote ?? ""} max={300} area onChange={(v) => edit({ back: { ...book.back, quote: v } })} />
                <BackField label="Said by" value={book.back.quoteBy ?? ""} max={80} onChange={(v) => edit({ back: { ...book.back, quoteBy: v } })} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <BackField label="ISBN" hint="Type your own, if you have bought one. Leave empty for none." value={book.back.isbn ?? ""} max={20} onChange={(v) => edit({ back: { ...book.back, isbn: v } })} />
                  <BackField label="Price" hint="For example ₦3,000. Shown with the ISBN box." value={book.back.price ?? ""} max={20} onChange={(v) => edit({ back: { ...book.back, price: v } })} />
                </div>
              </div>
              <BackPreview cover={cover} back={book.back} />
            </div>
          )}

          {tab === "preview" && (
            <div className="space-y-4">
              <p className="m-0 text-[13px] text-muted">This is how the book looks, page by page. Page breaks in the final PDF can move by a line or two. The PDF download unlocks when you publish the book.</p>
              <PrintPictures bookId={book.id} title={book.title} cover={cover} back={book.back} already={book.hasPrint} paid={book.paid} beforeDownload={settle} onDone={() => setBook((b) => (b ? { ...b, hasPrint: true } : b))} />
              {book.paid && <ShareBox book={book} onChange={(share) => setBook((b) => (b ? { ...b, share } : b))} />}
              {book.paid && <SellBox bookId={book.id} />}
              <BookPreview book={book} cover={cover} />
            </div>
          )}
        </div>
      </div>
    </BookFrame>
  );
}

function BackField({ label, hint, value, max, area, onChange }: { label: string; hint?: string; value: string; max: number; area?: boolean; onChange: (v: string) => void }) {
  return (
    <label className="block text-[12px] text-muted">{label}
      {area ? (
        <textarea aria-label={label} value={value} maxLength={max} rows={4} onChange={(e) => onChange(e.target.value)} className="mt-0.5 w-full rounded-[10px] border border-line-strong bg-card p-3 text-[14px] leading-relaxed text-ink focus:border-ink/40 focus:outline-none" />
      ) : (
        <input aria-label={label} className={cn(fieldClass, "mt-0.5 text-ink")} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && <span className="mt-0.5 block text-[12px]">{hint}</span>}
    </label>
  );
}

function BackPreview({ cover, back }: { cover: CoverSpec; back: BookBack }) {
  return (
    <div className="mx-auto w-full max-w-[300px] overflow-hidden border border-line shadow-sm">
      <BackCover spec={cover} back={back} className="block w-full" />
    </div>
  );
}

function PagesTab({ book, edit }: { book: SermonBook; edit: (p: Edit) => void }) {
  const s = book.settings;
  const [ref, w] = useWidth<HTMLDivElement>();
  const cols = w >= 640 ? 3 : 2;
  const thumb = w > 0 ? Math.floor((w - 12 * (cols - 1)) / cols) : 0;
  return (
    <div className="space-y-6" ref={ref}>
      <section className="space-y-2.5">
        <h2 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">Page design</h2>
        {thumb > 0 && (
          <ul className="m-0 grid list-none gap-3 p-0" style={{ gridTemplateColumns: `repeat(${cols}, ${thumb}px)` }}>
            {BOOK_DESIGNS.map((d) => (
              <li key={d.key}>
                <button type="button" onClick={() => edit({ design: d.key as DesignKey })} aria-label={d.label} aria-pressed={book.design === d.key} className={cn("block w-full rounded-[12px] border-2 p-2 text-left", book.design === d.key ? "border-brand-500 bg-brand-500/10" : "border-transparent hover:bg-sand")}>
                  <span aria-hidden="true" className="block"><DesignThumb design={d.key} settings={s} chapters={book.chapters} width={thumb - 20} /></span>
                  <span className="mt-1.5 block text-[14px] font-bold">{d.label}</span>
                  <span className="block text-[12px] text-muted">{d.note}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-5 sm:grid-cols-3">
        <div className="space-y-2">
          <h2 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">Accent colour</h2>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENTS.map((c) => (
              <button key={c} type="button" onClick={() => edit({ settings: { accent: c } })} aria-label={`Accent ${c}`} aria-pressed={s.accent.toLowerCase() === c} className={cn("size-8 rounded-full border-2", s.accent.toLowerCase() === c ? "border-ink" : "border-line")} style={{ background: c }} />
            ))}
            <input type="color" value={s.accent} onChange={(e) => edit({ settings: { accent: e.target.value } })} aria-label="Pick another accent colour" className="size-8 cursor-pointer rounded-full border border-line-strong bg-card p-0.5" />
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">Letters</h2>
          <div className="flex gap-1.5">
            {([["auto", "Design's own"], ["serif", "Serif"], ["sans", "Sans"]] as const).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={s.font === k} onClick={() => edit({ settings: { font: k } })} className={cn(smallButton, s.font === k && "border-brand-500 bg-brand-500/10 text-brand-500")}>{label}</button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="m-0 text-[13px] font-bold uppercase tracking-wide text-muted">Text size</h2>
          <div className="flex gap-1.5">
            {SIZE_LABELS.map((label, i) => (
              <button key={label} type="button" aria-pressed={s.size === i} onClick={() => edit({ settings: { size: i as 0 | 1 | 2 } })} className={cn(smallButton, s.size === i && "border-brand-500 bg-brand-500/10 text-brand-500")}>{label}</button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
