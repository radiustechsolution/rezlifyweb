"use client";

import { useEffect, useRef, useState } from "react";
import { MAIN_ORIGIN } from "@/lib/meet-host";

type Preview = { title: string; author: string | null; chapter: string; paragraphs: string[]; more: boolean };

const tokenOf = (...urls: (string | undefined)[]) => {
  for (const u of urls) {
    const m = (u ?? "").match(/\/(?:buy|read)\/([a-z0-9]{10})(?:[/?#]|$)/);
    if (m) return m[1];
  }
  return null;
};

/**
 * "Look inside": a small window with the first page of the book, so a reader can taste it without leaving the site.
 * The button only appears when the book has something to show, so a private or empty book shows nothing.
 */
export function LookInside({ buyUrl, readUrl, title, keepHref, keepLabel }: { buyUrl?: string; readUrl?: string; title: string; keepHref: string; keepLabel: string }) {
  const token = tokenOf(readUrl, buyUrl);
  const [data, setData] = useState<Preview | null>(null);
  const box = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!token) return;
    let live = true;
    fetch(`${MAIN_ORIGIN}/api/book-preview/${token}`)
      .then((res) => (res.ok ? (res.json() as Promise<{ preview: Preview | null }>) : null))
      .then((d) => { if (live && d?.preview) setData(d.preview); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [token]);

  if (!data) return null;
  return (
    <>
      <button type="button" className="sh-look" onClick={() => box.current?.showModal()}>Look inside</button>
      <dialog ref={box} className="sh-dlg" aria-label={`Look inside ${title}`} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}>
        <div className="sh-dlg-in">
          <button type="button" className="sh-dlg-x" aria-label="Close" onClick={() => box.current?.close()}>×</button>
          <p className="sh-dlg-eye">{data.author ? `${data.title || title} by ${data.author}` : data.title || title}</p>
          {data.chapter && <h3 className="sh-dlg-h">{data.chapter}</h3>}
          <div className={`sh-dlg-page${data.more ? " sh-fade" : ""}`}>
            {data.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <div className="sh-dlg-foot">
            <a href={keepHref} className="hr-btn hr-btn-fill" target="_blank" rel="noopener noreferrer">{keepLabel}</a>
            <button type="button" className="hr-btn" onClick={() => box.current?.close()}>Close</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
