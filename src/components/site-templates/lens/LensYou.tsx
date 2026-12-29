"use client";

import { useEffect, useRef, useState } from "react";
import "../shared/openings.css";

/**
 * The opening with one picture of the photographer and the words on it. A wide picture fills the space. An upright
 * one would be cut down to a face on a computer, so there it stands whole on one side, over a soft copy of itself.
 */
export function LensYou({ photo, name, intro, primary, secondary }: { photo: string; name: string; intro: string; primary: React.ReactNode; secondary: React.ReactNode }) {
  const img = useRef<HTMLImageElement>(null);
  const [upright, setUpright] = useState(false);
  const measure = (el: HTMLImageElement | null) => {
    if (el && el.naturalWidth) setUpright(el.naturalHeight > el.naturalWidth);
  };
  // A picture already loaded before the page came alive never fires "load", so look once as well.
  useEffect(() => measure(img.current), [photo]);

  return (
    <section id="top" className="an-bleed px-3 pt-3">
      <div className={`ln-open ln-you relative overflow-hidden rounded-[18px] bg-[#111] text-white ${upright ? "upright" : ""}`}>
        {photo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="" aria-hidden="true" className="ln-you-back" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={img} src={photo} alt={name} onLoad={(e) => measure(e.currentTarget)} className="ln-you-photo" />
          </>
        ) : (
          <div className="ln-empty absolute inset-0" role="img" aria-label="Your picture goes here" />
        )}
        <div className="ln-you-shade absolute inset-0" aria-hidden="true" />
        <div className="absolute bottom-0 left-0 box-border max-w-[640px] p-7 md:p-16">
          <h1 className="an-big m-0 text-[clamp(56px,10vw,140px)] leading-[.94]">{name}</h1>
          {intro && <p className="mb-0 mt-5 max-w-[420px] text-[19px] leading-[1.55]">{intro}</p>}
          <div className="mt-7 flex flex-wrap gap-3">{primary}{secondary}</div>
        </div>
      </div>
    </section>
  );
}
