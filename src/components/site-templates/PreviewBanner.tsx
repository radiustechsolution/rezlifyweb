"use client";

import { useEffect, useState } from "react";

/** A small bar over a shared preview: says it is not live yet and how long the link has left. */
export function PreviewBanner({ expiresAt }: { expiresAt: string }) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const end = new Date(expiresAt).getTime();
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const timer = window.setInterval(tick, 15000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  const minutes = left === null ? null : Math.ceil(left / 60000);
  const text = minutes === null ? "Preview" : left === 0 ? "This preview link has ended" : minutes <= 1 ? "Preview · ends in under a minute" : `Preview · not published yet · ends in ${minutes} min`;

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-3 z-[60] flex justify-center px-3">
      <span className="rounded-full bg-black/85 px-4 py-2 text-[13px] font-semibold text-white shadow-lg">{text}</span>
    </div>
  );
}
