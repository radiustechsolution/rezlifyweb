"use client";

import { useEffect, useRef } from "react";

export type Story = { id: string; title: string; meta?: string; photo?: string; body: string; link?: string; linkWords?: string };

/**
 * A button that opens the full story over the page. The story is in the page from the start, so search engines can
 * read it, and it has its own address (…#id) to share.
 */
export function Reader({ story, className, children }: { story: Story; className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  const open = () => {
    if (box.current?.open) return;
    box.current?.showModal();
    window.history.replaceState(window.history.state, "", `#${story.id}`);
  };

  useEffect(() => {
    // Two looks of the same list can hold the same story: only the first one opens it.
    if (window.location.hash === `#${story.id}` && !document.querySelector("dialog.anx-reader[open]")) box.current?.showModal();
  }, [story.id]);

  return (
    <>
      <button type="button" onClick={open} className={`anx-open cursor-pointer border-0 bg-transparent p-0 text-left ${className ?? ""}`} aria-label={`Read: ${story.title}`}>
        {children}
      </button>
      <dialog
        ref={box}
        className="anx-reader"
        aria-label={story.title}
        onClose={() => window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search)}
        onClick={(e) => e.target === box.current && box.current?.close()}
      >
        <article className="flex flex-col gap-4 p-5 md:p-10">
          <button type="button" onClick={() => box.current?.close()} className="anx-btn anx-line cursor-pointer self-end bg-transparent px-4 py-2 text-[14px] font-bold" style={{ color: "inherit" }}>
            Close
          </button>
          {story.meta && <span className="text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--an-act)" }}>{story.meta}</span>}
          <h2 className="an-big m-0 text-[clamp(26px,4vw,40px)] leading-[1.1]">{story.title}</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {story.photo && <img src={story.photo} alt="" loading="lazy" className="anx-round aspect-[16/9] w-full object-cover" />}
          <div className="whitespace-pre-line text-[16px] leading-[1.75] md:text-[17px]">{story.body}</div>
          {story.link && (
            <a href={story.link} {...(/^https?:/.test(story.link) ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="anx-btn inline-flex min-h-[48px] items-center self-start px-6 text-[15px] font-bold no-underline" style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}>
              {story.linkWords ?? "Visit"}
            </a>
          )}
        </article>
      </dialog>
    </>
  );
}
