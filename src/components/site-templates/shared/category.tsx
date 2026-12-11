"use client";

import { useEffect, useState } from "react";

/** The category a visitor chose (the page address ends ?cat=Shoes), and a way to go back to all products. */
export function useCategory(enabled = true): { category: string | null; set: (name: string | null) => void; fromUrl: boolean } {
  const [category, setCategory] = useState<string | null>(null);
  const [fromUrl, setFromUrl] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const cat = new URLSearchParams(window.location.search).get("cat");
    if (cat) {
      setCategory(cat.slice(0, 40));
      setFromUrl(true);
    }
  }, [enabled]);

  function set(name: string | null) {
    setCategory(name);
    if (name === null && fromUrl) {
      setFromUrl(false);
      const url = new URL(window.location.href);
      url.searchParams.delete("cat");
      window.history.replaceState(null, "", url.pathname + (url.search || "") + "#shop");
    }
  }

  return { category, set, fromUrl };
}

/** Shown on a category page: where you are, how many, and a way back. */
export function CategoryBar({ name, count, onBack }: { name: string; count: number; onBack: () => void }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b pb-4 md:mb-8" style={{ borderColor: "var(--an-line)" }}>
      <div>
        <button type="button" onClick={onBack} className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold" style={{ color: "var(--an-mu)" }}>← All products</button>
        <h3 className="an-big m-0 mt-1 text-[clamp(24px,3vw,34px)] leading-[1.1]">{name}</h3>
      </div>
      <span className="text-sm" style={{ color: "var(--an-mu)" }}>{count} {count === 1 ? "product" : "products"}</span>
    </div>
  );
}
