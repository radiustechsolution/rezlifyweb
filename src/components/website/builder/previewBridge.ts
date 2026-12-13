/**
 * Lets a tap on the website preview pick the section that was tapped, so its controls open straight away.
 * The preview is a page of our own on the same address, so the builder can listen inside it directly.
 * Designs mark each section with data-rz-section="id"; a design that doesn't is simply left alone.
 */

const STYLE_ID = "rz-edit-style";

const CSS = `
[data-rz-section]{position:relative;cursor:pointer}
[data-rz-section]::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:60;transition:box-shadow .12s ease,background-color .12s ease}
@media (hover:hover){[data-rz-section]:hover::after{box-shadow:inset 0 0 0 2px rgba(79,110,247,.5)}}
[data-rz-section][data-rz-on]::after{box-shadow:inset 0 0 0 3px #4f6ef7;background-color:rgba(79,110,247,.06)}
@media (prefers-reduced-motion:reduce){[data-rz-section]::after{transition:none}}
`;

type Handlers = { select: (id: number) => void };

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
    // The top bar and the foot are not sections: their links keep working as they do.
    if (target.closest("header, nav, footer")) return;
    const mark = target.closest<HTMLElement>("[data-rz-section]");
    const id = Number(mark?.dataset.rzSection);
    if (!mark || !Number.isInteger(id) || id <= 0) return;
    // A tap here means "edit this", so links and submit buttons do nothing. Other handlers (tabs, sliders) still run.
    event.preventDefault();
    handlers().select(id);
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
