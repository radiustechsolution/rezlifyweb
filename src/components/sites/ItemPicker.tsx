"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Choosing which items from the profile a section shows (products, projects, packages, reviews,
 * trades) and in what order. Automatic to start: the first ones from the profile, newest first.
 * Once the owner changes anything it's their own list; "Back to automatic" returns to the start.
 */

export type PickItem = { id: string | number; title: string; sub?: string | null; photo?: string | null };

export function ItemPicker({
  items,
  value,
  auto,
  limit,
  noun,
  onChange,
}: {
  /** Everything from the profile, newest first. */
  items: PickItem[];
  /** The owner's list (undefined: automatic). */
  value: (string | number)[] | undefined;
  /** How many show automatically. */
  auto: number;
  limit: number;
  /** "product", "project", "review"… */
  noun: string;
  onChange: (ids: (string | number)[] | null) => void;
}) {
  const [dragged, setDragged] = useState<number | null>(null);
  const byId = new Map(items.map((i) => [String(i.id), i]));
  const chosen = value ? value.map((id) => byId.get(String(id))).filter((i): i is PickItem => Boolean(i)) : items.slice(0, auto);
  const ids = chosen.map((i) => i.id);
  const rest = items.filter((i) => !ids.some((x) => String(x) === String(i.id)));
  const plural = `${noun}s`;

  if (!items.length) return <p className="text-sm text-muted">No {plural} on your business page yet. Add some there and they show here.</p>;

  const set = (next: (string | number)[]) => onChange(next.slice(0, limit));
  const move = (from: number, to: number) => {
    if (to < 0 || to >= ids.length || from === to) return;
    const next = [...ids];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    set(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted">
          {value ? (
            <>
              Showing your choice: {chosen.length} of {limit}. New {plural} aren&apos;t added until you pick them.
            </>
          ) : (
            <>
              Automatic: your newest {Math.min(auto, items.length)} {plural}, and new ones join by themselves. Change anything below to choose your own.
            </>
          )}
        </p>
        {value ? (
          <button type="button" onClick={() => onChange(null)} className="shrink-0 text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink">
            Back to automatic
          </button>
        ) : null}
      </div>

      {/* Showing, in order: drag, or use the arrows */}
      <ol className="space-y-1.5">
        {chosen.map((it, i) => (
          <li
            key={String(it.id)}
            draggable
            onDragStart={(e) => {
              setDragged(i);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragged !== null) move(dragged, i);
              setDragged(null);
            }}
            onDragEnd={() => setDragged(null)}
            className={cn("flex items-center gap-2 rounded-xl border border-line bg-card p-1.5 pr-1", dragged === i && "opacity-40")}
          >
            <span className="cursor-grab px-1 text-muted active:cursor-grabbing" title="Drag to move" aria-hidden>
              ⠿
            </span>
            <span className="w-5 text-center text-xs font-bold text-muted">{i + 1}</span>
            {it.photo !== undefined ? (
              // eslint-disable-next-line @next/next/no-img-element
              it.photo ? <img src={it.photo} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" /> : <span className="h-9 w-9 shrink-0 rounded-lg bg-sand" />
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{it.title}</span>
              {it.sub ? <span className="block truncate text-xs text-muted">{it.sub}</span> : null}
            </span>
            <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)} className="flex h-8 w-7 items-center justify-center rounded-lg text-ink-3 hover:bg-sand disabled:opacity-30">
              ↑
            </button>
            <button type="button" aria-label="Move down" disabled={i === chosen.length - 1} onClick={() => move(i, i + 1)} className="flex h-8 w-7 items-center justify-center rounded-lg text-ink-3 hover:bg-sand disabled:opacity-30">
              ↓
            </button>
            <button type="button" aria-label={`Take ${it.title} off the website`} onClick={() => set(ids.filter((x) => x !== it.id))} className="flex h-8 w-7 items-center justify-center rounded-lg text-muted hover:bg-sand hover:text-danger-600">
              ✕
            </button>
          </li>
        ))}
        {!chosen.length ? <li className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-sm text-muted">Nothing showing. Add {plural} below.</li> : null}
      </ol>

      {/* Not showing yet */}
      {rest.length ? (
        <details className="rounded-xl border border-line" open={!value && false}>
          <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">
            Add more {plural} <span className="font-normal text-muted">({rest.length} not showing)</span>
          </summary>
          <ul className="max-h-72 space-y-1 overflow-y-auto border-t border-line p-1.5">
            {rest.map((it) => (
              <li key={String(it.id)} className="flex items-center gap-2 rounded-lg p-1 hover:bg-sand">
                {it.photo !== undefined ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  it.photo ? <img src={it.photo} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" /> : <span className="h-9 w-9 shrink-0 rounded-lg bg-sand" />
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{it.title}</span>
                  {it.sub ? <span className="block truncate text-xs text-muted">{it.sub}</span> : null}
                </span>
                <button
                  type="button"
                  disabled={chosen.length >= limit}
                  onClick={() => set([...ids, it.id])}
                  className="h-8 shrink-0 rounded-lg bg-ink px-3 text-xs font-bold text-white disabled:opacity-30"
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
          {chosen.length >= limit ? <p className="px-3 pb-2.5 text-xs text-muted">That&apos;s the most for this section ({limit}). Take one off to add another.</p> : null}
        </details>
      ) : null}
    </div>
  );
}
