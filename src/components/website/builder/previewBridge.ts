/**
 * Lets a tap on the website preview pick the section that was tapped, and lets the words in it be typed over in place.
 * The preview is a page of our own on the same address, so the builder can listen inside it directly.
 * Designs mark each section with data-rz-section="id"; a design that doesn't is simply left alone.
 * Words are found by what they say: the tapped text is matched to the section's own text fields.
 * Words a design draws with <Words> (data-rz-words) can also be formatted: colour, size, weight, font, italic, underline.
 */
import { hasLook, lookStyle, sameLook, type FontKey, type Look, type Run, type SizeKey } from "@/lib/rich";

const STYLE_ID = "rz-edit-style";

const CSS = `
[data-rz-section]{position:relative;cursor:pointer}
[data-rz-section]::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:60;transition:box-shadow .12s ease,background-color .12s ease}
@media (hover:hover){[data-rz-section]:hover::after{box-shadow:inset 0 0 0 2px rgba(79,110,247,.5)}}
[data-rz-section][data-rz-on]::after{box-shadow:inset 0 0 0 3px #4f6ef7;background-color:rgba(79,110,247,.06)}
[data-rz-editing]{outline:2px solid #4f6ef7!important;outline-offset:4px;border-radius:3px;cursor:text!important;-webkit-user-select:text;user-select:text;text-transform:none}
@media (hover:hover){html[data-rz-bars~="menu"] header:hover{box-shadow:inset 0 0 0 2px rgba(79,110,247,.5)}html[data-rz-bars~="footer"] footer:hover{box-shadow:inset 0 0 0 2px rgba(79,110,247,.5)}}
@media (prefers-reduced-motion:reduce){[data-rz-section]::after{transition:none}}
`;

export type PickHow = { field?: string; typing?: boolean };
type Handlers = {
  select: (id: number, how?: PickHow) => void;
  edit: (id: number, key: string, value: string, runs: Run[] | null) => void;
  words: (id: number) => Record<string, string> | null;
  /** A tap on the top bar or the foot. With `probe` it only says whether that one can be opened. */
  bar?: (which: "menu" | "footer", probe?: boolean) => boolean;
};

/** What the formatting bar shows. A value of "mixed" means the chosen words differ. */
export type FormatState = {
  id: number;
  key: string;
  c?: string | "mixed";
  s?: SizeKey | "mixed";
  w?: number | "mixed";
  f?: FontKey | "mixed";
  i?: boolean | "mixed";
  u?: boolean | "mixed";
};

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const clean = (s: string) => s.replace(/ /g, " ");

/** Fields that hold an address, a picture or a choice, never words a person wrote. */
const NOT_WORDS = /^(photo|photos|width|iconColor|icon|rich|id|key|slug)$|(Url|Link|Icon|Style|At)$|^(primary|secondary|button|header|seeAll)(Link|Icon|Style)$/;

/** The pieces of a section's content that are words a person wrote: its own fields ("title") and those of list items ("items.2.name"). */
export function wordsOf(content: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  const take = (key: string, field: string, v: unknown) => {
    if (typeof v !== "string" || !norm(v) || v.length > 2000 || NOT_WORDS.test(field) || /^https?:\/\//i.test(v.trim())) return;
    out[key] = v;
  };
  for (const [k, v] of Object.entries(content)) take(k, k, v);
  if (Array.isArray(content.items)) {
    content.items.slice(0, 200).forEach((item, i) => {
      if (!item || typeof item !== "object") return;
      for (const [k, v] of Object.entries(item as Record<string, unknown>)) take(`items.${i}.${k}`, k, v);
    });
  }
  return out;
}

const lastPart = (key: string) => key.slice(key.lastIndexOf(".") + 1);

/** Which of the section's fields does the tapped piece of the page show? Answers the field and the element that holds exactly that text. */
function findWords(start: Element, mark: Element, words: Record<string, string>): { key: string; node: Element } | null {
  for (let at: Element | null = start; at && at !== mark; at = at.parentElement) {
    const said = norm(at.textContent ?? "");
    if (!said) continue;
    const keys = Object.keys(words).filter((k) => norm(words[k]) === said);
    if (keys.length === 0) continue;
    // Go down to the innermost element that says exactly this, then count same-worded ones in page order for repeats.
    let node: Element = at;
    for (let deeper = [...node.children].find((c) => norm(c.textContent ?? "") === said); deeper; deeper = [...node.children].find((c) => norm(c.textContent ?? "") === said)) node = deeper;
    // Words drawn with <Words> sit in their own mark: prefer it, so the whole field is the editable piece.
    const marked = node.closest("[data-rz-words]") ?? (node.querySelector(":scope > [data-rz-words]") as Element | null);
    if (marked && mark.contains(marked) && norm(marked.textContent ?? "") === said) {
      const field = marked.getAttribute("data-rz-words") ?? "";
      const options = keys.filter((k) => lastPart(k) === field);
      if (options.length > 0) {
        // Several items can say the same thing (two events named alike): count them in page order.
        const twins = [...mark.querySelectorAll("[data-rz-words]")].filter((e) => e.getAttribute("data-rz-words") === field && norm(e.textContent ?? "") === said);
        return { key: options[Math.min(Math.max(twins.indexOf(marked), 0), options.length - 1)], node: marked };
      }
    }
    const same = [...mark.querySelectorAll("*")].filter((e) => norm(e.textContent ?? "") === said && ![...e.children].some((c) => norm(c.textContent ?? "") === said));
    return { key: keys[Math.min(Math.max(same.indexOf(node), 0), keys.length - 1)], node };
  }
  return null;
}

/** Words inside a button or a form control are changed in the panel. Words inside a link can be typed over: the link just does not open while editing. */
const interactive = (el: Element) => !!el.closest("button, [role=button], label, input, textarea, select");

/* ------------------------------ runs and the page ------------------------------ */

function readLook(el: Element): Look {
  const d = (el as HTMLElement).dataset;
  const look: Look = {};
  if (d.rzC) look.c = d.rzC;
  if (d.rzS) look.s = d.rzS as SizeKey;
  if (d.rzW) look.w = Number(d.rzW);
  if (d.rzF) look.f = d.rzF as FontKey;
  if (d.rzI) look.i = true;
  if (d.rzU) look.u = true;
  return look;
}

function pushRun(out: Run[], run: Run) {
  const last = out[out.length - 1];
  if (last && sameLook(last, run)) last.t += run.t;
  else out.push(run);
}

function walk(n: Node, look: Look, out: Run[]) {
  if (n.nodeType === 3) {
    const t = clean(n.nodeValue ?? "");
    if (t) pushRun(out, { ...look, t });
  } else if (n.nodeType === 1) {
    const el = n as Element;
    if (el.tagName === "BR") return;
    const own = el.hasAttribute("data-rz-run") ? { ...look, ...readLook(el) } : look;
    el.childNodes.forEach((child) => walk(child, own, out));
  }
}

/** The words in a mark, as runs. */
function serialise(root: Element): Run[] {
  const out: Run[] = [];
  root.childNodes.forEach((child) => walk(child, {}, out));
  return out;
}

function build(doc: Document, runs: Run[]): DocumentFragment {
  const frag = doc.createDocumentFragment();
  for (const run of runs) {
    if (!hasLook(run)) {
      frag.appendChild(doc.createTextNode(run.t));
      continue;
    }
    const span = doc.createElement("span");
    span.setAttribute("data-rz-run", "");
    if (run.c) span.setAttribute("data-rz-c", run.c);
    if (run.s) span.setAttribute("data-rz-s", run.s);
    if (run.w) span.setAttribute("data-rz-w", String(run.w));
    if (run.f) span.setAttribute("data-rz-f", run.f);
    if (run.i) span.setAttribute("data-rz-i", "1");
    if (run.u) span.setAttribute("data-rz-u", "1");
    Object.assign(span.style, lookStyle(run));
    span.textContent = run.t;
    frag.appendChild(span);
  }
  return frag;
}

function offsetsOf(node: Element, doc: Document): { start: number; end: number } | null {
  const sel = doc.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const r = sel.getRangeAt(0);
  if (!node.contains(r.startContainer) || !node.contains(r.endContainer)) return null;
  const pre = r.cloneRange();
  pre.selectNodeContents(node);
  pre.setEnd(r.startContainer, r.startOffset);
  const start = clean(pre.toString()).length;
  return { start, end: start + clean(r.toString()).length };
}

function select(doc: Document, node: Element, start: number, end: number) {
  const sel = doc.getSelection();
  if (!sel) return;
  const walker = doc.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  let pos = 0;
  let from: [Node, number] | null = null;
  let to: [Node, number] | null = null;
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const len = (t.nodeValue ?? "").length;
    if (!from && start <= pos + len) from = [t, start - pos];
    if (!to && end <= pos + len) to = [t, end - pos];
    pos += len;
    if (from && to) break;
  }
  const range = doc.createRange();
  if (from && to) {
    range.setStart(from[0], from[1]);
    range.setEnd(to[0], to[1]);
  } else {
    range.selectNodeContents(node);
    range.collapse(false);
  }
  sel.removeAllRanges();
  sel.addRange(range);
}

type Patch = { c?: string | null; s?: SizeKey | null; w?: number | null; f?: FontKey | null; i?: boolean | null; u?: boolean | null };

/** The runs with a look given to the letters from start to end. A null value takes that look away. */
function paint(runs: Run[], start: number, end: number, patch: Patch): Run[] {
  const out: Run[] = [];
  let pos = 0;
  for (const run of runs) {
    const a = pos;
    const b = pos + run.t.length;
    pos = b;
    if (end <= a || start >= b) {
      pushRun(out, { ...run });
      continue;
    }
    const s = Math.max(start, a) - a;
    const e = Math.min(end, b) - a;
    if (s > 0) pushRun(out, { ...run, t: run.t.slice(0, s) });
    const mid: Run = { ...run, t: run.t.slice(s, e) };
    for (const [k, v] of Object.entries(patch) as [keyof Patch, unknown][]) {
      if (v === null || v === false || v === undefined) delete (mid as Record<string, unknown>)[k];
      else (mid as Record<string, unknown>)[k] = v;
    }
    pushRun(out, mid);
    if (e < run.t.length) pushRun(out, { ...run, t: run.t.slice(e) });
  }
  return out;
}

function lookOver(runs: Run[], start: number, end: number): Omit<FormatState, "id" | "key"> {
  const keys = ["c", "s", "w", "f", "i", "u"] as const;
  const seen: Record<string, Set<unknown>> = Object.fromEntries(keys.map((k) => [k, new Set()]));
  let pos = 0;
  for (const run of runs) {
    const a = pos;
    pos += run.t.length;
    if (end > start && (end <= a || start >= pos)) continue;
    for (const k of keys) seen[k].add(k === "i" || k === "u" ? !!run[k] : run[k]);
  }
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    const values = [...seen[k]];
    out[k] = values.length > 1 ? "mixed" : values[0];
  }
  return out as Omit<FormatState, "id" | "key">;
}

/* ------------------------------ typing in place ------------------------------ */

type Session = {
  doc: Document;
  node: HTMLElement;
  id: number;
  key: string;
  rich: boolean;
  sel: { start: number; end: number } | null;
  finish: (save: boolean) => void;
};

let session: Session | null = null;
let holdUntil = 0;
let listener: ((state: FormatState | null) => void) | null = null;

/** The formatting bar asks to hear when words that can be formatted are being typed over. */
export function onFormatState(fn: (state: FormatState | null) => void): () => void {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}

/** Called as the bar is pressed, so losing the cursor to it does not end the typing. */
export function holdEditing() {
  holdUntil = Date.now() + 1500;
}

/** Ends the typing now and saves it. */
export function endEditing() {
  session?.finish(true);
}

function emit() {
  if (!session || !session.rich || !listener) return;
  const { doc, node, id, key } = session;
  const runs = serialise(node);
  const total = runs.reduce((n, r) => n + r.t.length, 0);
  const sel = offsetsOf(node, doc) ?? session.sel ?? { start: 0, end: total };
  const whole = sel.start === sel.end;
  listener({ id, key, ...lookOver(runs, whole ? 0 : sel.start, whole ? total : sel.end) });
}

/** Gives the chosen letters (or all of them, when only the cursor is placed) a look. */
export function applyFormat(patch: Patch) {
  if (!session || !session.rich) return;
  const { doc, node } = session;
  const runs = serialise(node);
  const total = runs.reduce((n, r) => n + r.t.length, 0);
  if (total === 0) return;
  const sel = offsetsOf(node, doc) ?? session.sel ?? { start: 0, end: total };
  const whole = sel.start === sel.end;
  const next = paint(runs, whole ? 0 : sel.start, whole ? total : sel.end, patch);
  node.replaceChildren(build(doc, next));
  node.focus({ preventScroll: true });
  select(doc, node, sel.start, sel.end);
  session.sel = sel;
  holdUntil = 0;
  emit();
}

export function toggleBold() {
  if (!session) return;
  const state = currentState();
  applyFormat({ w: state && typeof state.w === "number" && state.w >= 700 ? null : 700 });
}
export function toggleItalic() {
  const state = currentState();
  applyFormat({ i: state?.i === true ? null : true });
}
export function toggleUnderline() {
  const state = currentState();
  applyFormat({ u: state?.u === true ? null : true });
}

/** Takes every look off the chosen words. */
export function clearFormat() {
  applyFormat({ c: null, s: null, w: null, f: null, i: null, u: null });
}

function currentState(): FormatState | null {
  if (!session) return null;
  const { doc, node, id, key } = session;
  const runs = serialise(node);
  const total = runs.reduce((n, r) => n + r.t.length, 0);
  const sel = offsetsOf(node, doc) ?? session.sel ?? { start: 0, end: total };
  const whole = sel.start === sel.end;
  return { id, key, ...lookOver(runs, whole ? 0 : sel.start, whole ? total : sel.end) };
}

function putCaret(doc: Document, node: HTMLElement, x: number, y: number) {
  try {
    const sel = doc.getSelection();
    if (!sel) return;
    const range = doc.createRange();
    const d = doc as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null; caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
    const at = d.caretRangeFromPoint?.(x, y);
    const pos = at ? null : d.caretPositionFromPoint?.(x, y);
    if (at && node.contains(at.startContainer)) {
      sel.removeAllRanges();
      sel.addRange(at);
    } else if (pos && node.contains(pos.offsetNode)) {
      range.setStart(pos.offsetNode, pos.offset);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      range.selectNodeContents(node);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  } catch {
    // The cursor simply starts where the browser puts it.
  }
}

/** Makes one piece of text typeable in place. It saves when you finish (click away or Enter) and Escape puts it back. */
function startTyping(doc: Document, node: HTMLElement, id: number, key: string, original: string, handlers: () => Handlers, x: number, y: number) {
  session?.finish(true);
  const rich = node.hasAttribute("data-rz-words");
  const beforeHtml = node.innerHTML;
  const beforeRuns = rich ? serialise(node) : null;
  let cancelled = false;
  let done = false;

  node.setAttribute("contenteditable", rich ? "true" : "plaintext-only");
  if (!rich && node.contentEditable !== "plaintext-only") node.setAttribute("contenteditable", "true");
  node.setAttribute("data-rz-editing", "");
  node.setAttribute("spellcheck", "true");
  // Selecting words inside a link must not start dragging the link.
  const link = node.closest("a");
  const linkDrag = link?.getAttribute("draggable") ?? null;
  link?.setAttribute("draggable", "false");
  node.focus({ preventScroll: true });
  putCaret(doc, node, x, y);

  const onKey = (e: KeyboardEvent) => {
    const mod = e.metaKey || e.ctrlKey;
    if (e.key === "Enter") {
      e.preventDefault();
      node.blur();
      finish();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelled = true;
      node.blur();
      finish();
    } else if (rich && mod && e.key.toLowerCase() === "b") {
      e.preventDefault();
      toggleBold();
    } else if (rich && mod && e.key.toLowerCase() === "i") {
      e.preventDefault();
      toggleItalic();
    } else if (rich && mod && e.key.toLowerCase() === "u") {
      e.preventDefault();
      toggleUnderline();
    }
  };
  const onPaste = (e: ClipboardEvent) => {
    // Plain words only, whatever was copied.
    e.preventDefault();
    doc.execCommand("insertText", false, norm(e.clipboardData?.getData("text/plain") ?? ""));
  };
  const onSelection = () => {
    if (!session || session.node !== node) return;
    const sel = offsetsOf(node, doc);
    if (sel) session.sel = sel;
    emit();
  };
  const onBlur = () => {
    // The formatting bar was just pressed: it gives the cursor back.
    if (Date.now() < holdUntil) return;
    finish();
  };

  function finish() {
    if (done) return;
    done = true;
    node.removeEventListener("keydown", onKey);
    node.removeEventListener("paste", onPaste);
    node.removeEventListener("blur", onBlur);
    doc.removeEventListener("selectionchange", onSelection);
    const runs = rich ? serialise(node) : null;
    node.removeAttribute("contenteditable");
    node.removeAttribute("data-rz-editing");
    node.removeAttribute("spellcheck");
    if (link) {
      if (linkDrag === null) link.removeAttribute("draggable");
      else link.setAttribute("draggable", linkDrag);
    }
    if (session?.node === node) session = null;
    listener?.(null);

    if (cancelled) {
      node.innerHTML = beforeHtml;
      return;
    }
    if (runs && beforeRuns) {
      const plain = runs.map((r) => r.t).join("");
      const changed = plain !== beforeRuns.map((r) => r.t).join("") || runs.length !== beforeRuns.length || runs.some((r, i) => r.t !== beforeRuns[i].t || !sameLook(r, beforeRuns[i]));
      if (changed) handlers().edit(id, key, plain, runs.some(hasLook) ? runs : null);
    } else {
      const now = clean(node.textContent ?? "");
      if (now !== original) handlers().edit(id, key, now, null);
    }
  }

  session = { doc, node, id, key, rich, sel: null, finish: () => finish() };
  node.addEventListener("keydown", onKey);
  node.addEventListener("paste", onPaste);
  node.addEventListener("blur", onBlur);
  doc.addEventListener("selectionchange", onSelection);
  emit();
}

/** Starts listening inside one preview page. Answers a function that stops it. */
export function wirePreview(doc: Document, handlers: () => Handlers): () => void {
  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    doc.head.appendChild(style);
  }

  // Which of the top bar and the foot open something here: the page outlines them when the pointer is over them.
  doc.documentElement.setAttribute("data-rz-bars", (["menu", "footer"] as const).filter((w) => handlers().bar?.(w, true)).join(" "));

  const onClick = (event: MouseEvent) => {
    // Elements inside the preview belong to its own page, so instanceof against ours would always fail.
    const target = event.target as Element | null;
    if (!target || typeof target.closest !== "function") return;
    // Words being typed over: the click just moves the cursor (and a link around them does not open).
    if (target.closest("[data-rz-editing]")) {
      event.preventDefault();
      return;
    }
    // The top bar and the foot open their own settings. The phone menu's own buttons and the drop-down arrows keep working.
    // A menu-like list inside a section, such as a shop's category list, belongs to that section.
    const bar = target.closest("header, nav, footer");
    if (bar && (!bar.closest("[data-rz-section]") || bar.closest(".hr-bar"))) {
      if (target.closest(".hr-mm, .hr-mm-toggle, .hr-mm-back, .hr-mb, .hr-dd-btn")) return;
      const which = target.closest("footer") ? "footer" : "menu";
      if (handlers().bar?.(which)) {
        event.preventDefault();
        session?.finish(true);
      }
      return;
    }
    const mark = target.closest<HTMLElement>("[data-rz-section]");
    const id = Number(mark?.dataset.rzSection);
    if (!mark || !Number.isInteger(id) || id <= 0) return;
    // A tap here means "edit this", so links and submit buttons do nothing. Other handlers (tabs, sliders) still run.
    event.preventDefault();
    session?.finish(true);

    const words = handlers().words(id);
    const found = words ? findWords(target, mark, words) : null;
    if (found && words && !interactive(found.node) && found.node instanceof (doc.defaultView?.HTMLElement ?? HTMLElement)) {
      handlers().select(id, { typing: true });
      startTyping(doc, found.node as HTMLElement, id, found.key, words[found.key], handlers, event.clientX, event.clientY);
    } else {
      handlers().select(id, found ? { field: found.key } : undefined);
    }
  };

  const onSaveKey = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "s") {
      e.preventDefault();
      window.dispatchEvent(new Event("rz-save"));
    }
  };
  doc.addEventListener("click", onClick, true);
  doc.addEventListener("keydown", onSaveKey, true);
  return () => {
    doc.removeEventListener("click", onClick, true);
    doc.removeEventListener("keydown", onSaveKey, true);
  };
}

/** Outlines the chosen section in the preview. Answers whether the section is on this page. */
export function highlightSection(doc: Document, id: number | null, scrollTo = false): boolean {
  let found: HTMLElement | null = null;
  doc.querySelectorAll<HTMLElement>("[data-rz-on]").forEach((el) => el.removeAttribute("data-rz-on"));
  if (id !== null) {
    found = doc.querySelector<HTMLElement>(`[data-rz-section="${id}"]`);
    found?.setAttribute("data-rz-on", "");
  }
  if (found && scrollTo) {
    const reduce = doc.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches;
    found.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }
  return !!found;
}
