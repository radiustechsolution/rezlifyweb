/**
 * Lets a tap on the website preview pick the section that was tapped, and lets the words in it be typed over in place.
 * The preview is a page of our own on the same address, so the builder can listen inside it directly.
 * Designs mark each section with data-rz-section="id"; a design that doesn't is simply left alone.
 * Words are found by what they say: the tapped text is matched to the section's own text fields, so designs need no extra marks.
 */

const STYLE_ID = "rz-edit-style";

const CSS = `
[data-rz-section]{position:relative;cursor:pointer}
[data-rz-section]::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:60;transition:box-shadow .12s ease,background-color .12s ease}
@media (hover:hover){[data-rz-section]:hover::after{box-shadow:inset 0 0 0 2px rgba(79,110,247,.5)}}
[data-rz-section][data-rz-on]::after{box-shadow:inset 0 0 0 3px #4f6ef7;background-color:rgba(79,110,247,.06)}
[data-rz-editing]{outline:2px solid #4f6ef7!important;outline-offset:4px;border-radius:3px;cursor:text!important;-webkit-user-select:text;user-select:text;text-transform:none}
@media (prefers-reduced-motion:reduce){[data-rz-section]::after{transition:none}}
`;

export type PickHow = { field?: string; typing?: boolean };
type Handlers = {
  select: (id: number, how?: PickHow) => void;
  edit: (id: number, key: string, value: string) => void;
  words: (id: number) => Record<string, string> | null;
};

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

/** The pieces of a section's content that are words a person wrote (not addresses, picture paths or looks). */
export function wordsOf(content: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(content)) {
    if (typeof v !== "string" || !norm(v)) continue;
    if (k === "photo" || k === "width" || k === "iconColor" || k.endsWith("At") || /^(primary|secondary|button|header|seeAll)(Link|Icon|Style)$/.test(k)) continue;
    out[k] = v;
  }
  return out;
}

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
    const same = [...mark.querySelectorAll("*")].filter((e) => norm(e.textContent ?? "") === said && ![...e.children].some((c) => norm(c.textContent ?? "") === said));
    return { key: keys[Math.min(Math.max(same.indexOf(node), 0), keys.length - 1)], node };
  }
  return null;
}

/** Links and buttons stay as they are: their words are changed in the panel. */
const interactive = (el: Element) => !!el.closest("a, button, [role=button], label, input, textarea, select");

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
  const before = node.textContent ?? "";
  let cancelled = false;
  node.setAttribute("contenteditable", "plaintext-only");
  if (node.contentEditable !== "plaintext-only") node.setAttribute("contenteditable", "true");
  node.setAttribute("data-rz-editing", "");
  node.setAttribute("spellcheck", "true");
  node.focus({ preventScroll: true });
  putCaret(doc, node, x, y);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      node.blur();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelled = true;
      node.blur();
    }
  };
  const onPaste = (e: ClipboardEvent) => {
    // Plain words only, whatever was copied.
    e.preventDefault();
    doc.execCommand("insertText", false, norm(e.clipboardData?.getData("text/plain") ?? ""));
  };
  const finish = () => {
    node.removeEventListener("keydown", onKey);
    node.removeEventListener("paste", onPaste);
    node.removeAttribute("contenteditable");
    node.removeAttribute("data-rz-editing");
    node.removeAttribute("spellcheck");
    const now = norm(node.textContent ?? "");
    if (cancelled) {
      node.textContent = before;
    } else if (now !== norm(original)) {
      handlers().edit(id, key, now);
    }
  };
  node.addEventListener("keydown", onKey);
  node.addEventListener("paste", onPaste);
  node.addEventListener("blur", finish, { once: true });
}

/** Starts listening inside one preview page. Answers a function that stops it. */
export function wirePreview(doc: Document, handlers: () => Handlers): () => void {
  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    doc.head.appendChild(style);
  }

  const onClick = (event: MouseEvent) => {
    // Elements inside the preview belong to its own page, so instanceof against ours would always fail.
    const target = event.target as Element | null;
    if (!target || typeof target.closest !== "function") return;
    // Words being typed over: the click just moves the cursor.
    if (target.closest("[data-rz-editing]")) return;
    // The top bar and the foot are not sections: their links keep working as they do.
    if (target.closest("header, nav, footer")) return;
    const mark = target.closest<HTMLElement>("[data-rz-section]");
    const id = Number(mark?.dataset.rzSection);
    if (!mark || !Number.isInteger(id) || id <= 0) return;
    // A tap here means "edit this", so links and submit buttons do nothing. Other handlers (tabs, sliders) still run.
    event.preventDefault();

    const words = handlers().words(id);
    const found = words ? findWords(target, mark, words) : null;
    if (found && words && !interactive(found.node) && found.node instanceof (doc.defaultView?.HTMLElement ?? HTMLElement)) {
      handlers().select(id, { typing: true });
      startTyping(doc, found.node as HTMLElement, id, found.key, words[found.key], handlers, event.clientX, event.clientY);
    } else {
      handlers().select(id, found ? { field: found.key } : undefined);
    }
  };

  doc.addEventListener("click", onClick, true);
  return () => doc.removeEventListener("click", onClick, true);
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
