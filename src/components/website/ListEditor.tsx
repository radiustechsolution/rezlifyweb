"use client";

import { useEffect, useState } from "react";
import { MAX_LIST_ITEMS, uploadSitePhoto, type ListKind } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { ICONS, ICON_KEYS, Icon, isIconKey } from "../site-templates/shared/icons";
import { LinkChooser, type PageChoice } from "./LinkChooser";
import { fetchGalleries, type Gallery } from "@/lib/site-galleries";
import { AudioField } from "./AudioField";
import { FileField } from "./FileField";
import { MyBooksPicker } from "./MyBooksPicker";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const small = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";

type Row = Record<string, unknown>;

/** One box in a row. Saves when the owner leaves it, and only if it changed. */
function Box({ label, long, tall, value, busy, onCommit }: { label: string; long?: boolean; tall?: boolean; value: string; busy: boolean; onCommit: (value: string) => void }) {
  const [draft, setDraft] = useState(value);
  const commit = () => draft !== value && onCommit(draft);
  return (
    <label className="block">
      <span className="text-[12px] text-muted">{label}</span>
      {long ? (
        <textarea className={cn(field, "mt-0.5 py-2", tall ? "h-56" : "h-20")} value={draft} disabled={busy} onChange={(e) => setDraft(e.target.value)} onBlur={commit} />
      ) : (
        <input className={cn(field, "mt-0.5")} value={draft} disabled={busy} onChange={(e) => setDraft(e.target.value)} onBlur={commit} />
      )}
    </label>
  );
}

/** A row's link to its photos: one of the owner's albums, or a link they paste. */
function AlbumLink({ label, value, galleries, busy, onPick }: { label: string; value: string; galleries: Gallery[] | null; busy: boolean; onPick: (value: string) => void }) {
  const match = galleries?.find((g) => g.shareUrl === value);
  const [pasting, setPasting] = useState(false);
  const custom = pasting || (!!value && !match);
  const chosen = match ? match.shareUrl : custom ? "__link" : "";
  return (
    <div className="space-y-1.5">
      <label className="block">
        <span className="text-[12px] text-muted">{label}</span>
        <select className={cn(field, "mt-0.5")} value={chosen} disabled={busy || galleries === null} onChange={(e) => {
          const v = e.target.value;
          if (v === "__link") return setPasting(true);
          setPasting(false);
          if (v !== value) onPick(v);
        }}>
          <option value="">No photos link</option>
          {(galleries ?? []).map((g) => (
            <option key={g.id} value={g.shareUrl}>{g.title}{!g.isActive || g.isExpired ? " (its link is switched off)" : ""}</option>
          ))}
          <option value="__link">A link I paste</option>
        </select>
      </label>
      {galleries !== null && galleries.length === 0 && <p className="m-0 text-[12px] text-muted">You have no albums yet. Make one in <a href="/account/website/galleries" className="font-semibold text-ink underline">Galleries</a>, then choose it here.</p>}
      {custom && <Box key={value} label="Paste the link" value={match ? "" : value} busy={busy} onCommit={(v) => onPick(v)} />}
    </div>
  );
}

/** Add, change, reorder and remove the rows inside a section. */
export function ListEditor({ kind, content, busy, pages = [], onSave }: { kind: ListKind; content: Record<string, unknown>; busy: boolean; pages?: PageChoice[]; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const rows: Row[] = Array.isArray(content.items) ? (content.items as unknown[]).filter((r): r is Row => !!r && typeof r === "object") : [];
  const [sending, setSending] = useState<number | null>(null);
  const [error, setError] = useState("");
  const locked = busy || sending !== null;
  const wantsAlbums = kind.fields.some((f) => f.album);
  const [galleries, setGalleries] = useState<Gallery[] | null>(null);
  useEffect(() => {
    if (!wantsAlbums) return;
    let live = true;
    fetchGalleries().then((g) => live && setGalleries(g)).catch(() => live && setGalleries([]));
    return () => { live = false; };
  }, [wantsAlbums]);

  const save = (items: Row[]) => onSave({ ...content, items });
  const change = (i: number, key: string, value: string) => save(rows.map((r, n) => (n === i ? { ...r, [key]: value } : r)));
  const move = (i: number, by: -1 | 1) => {
    const next = [...rows];
    const [row] = next.splice(i, 1);
    next.splice(i + by, 0, row);
    return save(next);
  };

  async function photo(i: number, key: string, files: FileList | null) {
    if (!files?.[0]) return;
    setError("");
    setSending(i);
    try {
      const url = await uploadSitePhoto(files[0]);
      await change(i, key, url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The photo could not be saved.");
    } finally {
      setSending(null);
    }
  }

  return (
    <div className="space-y-2.5">
      <p className="text-[13px] font-semibold capitalize">{kind.noun}s</p>
      {kind.noun === "book" && <MyBooksPicker rows={rows} busy={locked} onAdd={(item) => void save([...rows, item])} />}
      {rows.length === 0 && <p className="text-[13px] text-muted">Nothing here yet.</p>}
      <ol className="space-y-2.5">
        {rows.map((row, i) => (
          <li key={i} className="space-y-2 rounded-[12px] border border-line bg-paper p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold uppercase tracking-wide text-muted">{kind.noun} {i + 1}</span>
              <span className="flex gap-1.5">
                <button type="button" className={small} disabled={locked || i === 0} onClick={() => void move(i, -1)} aria-label={`Move ${kind.noun} up`}>↑</button>
                <button type="button" className={small} disabled={locked || i === rows.length - 1} onClick={() => void move(i, 1)} aria-label={`Move ${kind.noun} down`}>↓</button>
                <button type="button" className={cn(small, "text-red-600")} disabled={locked} onClick={() => void save(rows.filter((_, n) => n !== i))}>Remove</button>
              </span>
            </div>
            {kind.fields.map((f) =>
              f.file ? (
                <FileField key={f.key} label={f.label} value={typeof row[f.key] === "string" ? (row[f.key] as string) : ""} busy={locked} onPick={(url, info) => void save(rows.map((r, n) => (n === i ? { ...r, [f.key]: url, ...(info ? { size: info.size, name: r.name || info.name } : {}) } : r)))} />
              ) : f.audio ? (
                <AudioField key={f.key} label={f.label} value={typeof row[f.key] === "string" ? (row[f.key] as string) : ""} busy={locked} onPick={(v) => void change(i, f.key, v)} />
              ) : f.album ? (
                <AlbumLink key={f.key} label={f.label} value={typeof row[f.key] === "string" ? (row[f.key] as string) : ""} galleries={galleries} busy={locked} onPick={(v) => void change(i, f.key, v)} />
              ) : f.key === "link" ? (
                <LinkChooser key={`${f.key}-${String(row[f.key] ?? "")}`} usual={f.usual} label={f.label.replace(/ \(leave empty[^)]*\)/, "")} value={typeof row[f.key] === "string" ? (row[f.key] as string) : ""} busy={locked} pages={pages} onPick={(v) => void change(i, f.key, v)} />
              ) : f.icon ? (
                <IconPicker key={f.key} label={f.label} value={typeof row[f.key] === "string" ? (row[f.key] as string) : ""} busy={locked} onPick={(v) => void change(i, f.key, v)} />
              ) : f.photo ? (
                <div key={f.key} className="flex items-center gap-2.5">
                  {typeof row[f.key] === "string" && row[f.key] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={row[f.key] as string} alt="" className="size-14 rounded-[10px] border border-line-strong object-cover" />
                  ) : null}
                  <label className={cn(small, "relative cursor-pointer overflow-hidden", locked && "pointer-events-none opacity-50")}>
                    {sending === i ? "Saving…" : `${row[f.key] ? "Change" : "Add"} ${/^(Before|After) /.test(f.label) ? f.label.toLowerCase() : "photo"}`}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default" disabled={locked} onChange={(e) => { void photo(i, f.key, e.target.files); e.target.value = ""; }} />
                  </label>
                  {typeof row[f.key] === "string" && row[f.key] ? (
                    <button type="button" className={small} disabled={locked} onClick={() => void change(i, f.key, "")}>Remove photo</button>
                  ) : null}
                </div>
              ) : (
                <Box key={`${f.key}-${String(row[f.key] ?? "")}`} label={f.label} long={f.long} tall={f.tall} value={typeof row[f.key] === "string" ? (row[f.key] as string) : ""} busy={locked} onCommit={(v) => void change(i, f.key, v)} />
              ),
            )}
          </li>
        ))}
      </ol>
      {error && <p role="alert" className="text-[13px] text-red-600">{error}</p>}
      <button type="button" className={small} disabled={locked || rows.length >= MAX_LIST_ITEMS} onClick={() => void save([...rows, Object.fromEntries(kind.fields.map((f) => [f.key, ""]))])}>
        + Add {kind.noun}
      </button>
    </div>
  );
}

/** Pick one of our icons for a row, or none. Folded away until the owner wants to change it. */
export function IconPicker({ label, value, busy, onPick }: { label: string; value: string; busy: boolean; onPick: (key: string) => void }) {
  return (
    <details className="rounded-[10px] border border-line bg-card">
      <summary className="flex min-h-10 cursor-pointer items-center gap-2.5 px-3 text-[13px] font-semibold">
        <span className="flex size-7 items-center justify-center rounded-[8px] bg-ink/5">{isIconKey(value) ? <Icon name={value} size={18} /> : <span className="text-muted">–</span>}</span>
        {label}: {isIconKey(value) ? ICONS[value].label : "None"}
      </summary>
      <div className="flex flex-wrap gap-1.5 border-t border-line p-2.5">
        <button type="button" disabled={busy} onClick={() => onPick("")} aria-pressed={value === ""} className={cn("h-9 rounded-[8px] border px-3 text-[12px] font-semibold", value === "" ? "border-ink bg-ink/5" : "border-line-strong")}>
          None
        </button>
        {ICON_KEYS.map((key) => (
          <button key={key} type="button" disabled={busy} onClick={() => onPick(key)} aria-label={ICONS[key].label} title={ICONS[key].label} aria-pressed={value === key} className={cn("flex size-9 items-center justify-center rounded-[8px] border", value === key ? "border-ink bg-ink/5" : "border-line-strong hover:border-ink/40")}>
            <Icon name={key} size={18} />
          </button>
        ))}
      </div>
    </details>
  );
}
