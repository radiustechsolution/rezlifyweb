"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Gallery, GalleryDownload, GalleryInput } from "@/lib/site-galleries";
import { fieldClass, Group, Panel } from "../builder/Group";
import { Ico } from "../builder/icons";

const DOWNLOADS: { key: GalleryDownload; label: string; hint: string }[] = [
  { key: "off", label: "No downloads", hint: "People can look, not save." },
  { key: "web", label: "Web size", hint: "Light and sharp on screen. Good for sharing." },
  { key: "original", label: "Original", hint: "The full file you uploaded." },
];

const downloadLabel = (key: GalleryDownload) => DOWNLOADS.find((d) => d.key === key)?.label ?? "";

const gradientButton = "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-50";
const quietButton = "inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong bg-card px-3.5 text-sm font-semibold hover:border-ink/40 disabled:opacity-50";

/** A small on and off switch. */
function Switch({ on, disabled, label, onChange }: { on: boolean; disabled?: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50", on ? "bg-brand-500" : "bg-line-strong")}>
      <span className={cn("absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform", on && "translate-x-5")} />
    </button>
  );
}

/** The optional PIN: 4 to 6 digits, shown back to the photographer so they can tell the client. */
function PinField({ pin, busy, onSave }: { pin: string | null; busy: boolean; onSave: (pin: string | null) => void }) {
  const [draft, setDraft] = useState(pin ?? "");
  const valid = /^\d{4,6}$/.test(draft);

  return (
    <div>
      <label htmlFor="gallery-pin" className="text-[13px] font-semibold">PIN <span className="font-normal text-muted">(optional)</span></label>
      <div className="mt-1.5 flex flex-wrap gap-2">
        <input id="gallery-pin" value={draft} inputMode="numeric" autoComplete="off" maxLength={6} placeholder="4 to 6 digits" onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))} className={cn(fieldClass, "w-36 tracking-[0.2em]")} />
        <button type="button" disabled={busy || !valid || draft === (pin ?? "")} onClick={() => onSave(draft)} className={quietButton}>{pin ? "Change" : "Set PIN"}</button>
        {pin && <button type="button" disabled={busy} onClick={() => { setDraft(""); onSave(null); }} className={quietButton}>Remove</button>}
      </div>
      <p className="m-0 mt-2 text-[12px] text-muted">{pin ? "People enter this PIN to see the pictures. Send it separately from the link. Changing it signs everyone out." : "Ask for a PIN before anyone can see the pictures."}</p>
    </div>
  );
}

/** Everything about who may see one project and what they may do: the link, the PIN, the end date and the downloads. */
export function ProjectSettings({ gallery: g, busy, onUpdate, onCopy, onDelete }: { gallery: Gallery; busy: boolean; onUpdate: (input: GalleryInput, done?: string) => void; onCopy: (url: string) => void; onDelete: () => void }) {
  return (
    <Panel>
      <div className="border-b border-line bg-brand-50 px-4 py-3.5">
        <h2 className="m-0 truncate text-[17px] font-extrabold">{g.title}</h2>
        <p className="m-0 mt-0.5 text-[13px] text-muted">Who can see this project, and what they can do.</p>
      </div>

      <Group title="Share link" icon="share" hint={g.isExpired ? "Expired" : g.isActive ? "Link is on" : "Link is off"} defaultOpen>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold">Link is {g.isActive ? "on" : "off"}</span>
          <Switch on={g.isActive} disabled={busy} label="Link is on" onChange={(on) => onUpdate({ is_active: on }, on ? "The link is on." : "The link is off. Nobody can open it.")} />
        </div>
        <input readOnly value={g.shareUrl} aria-label="Private link" onFocus={(e) => e.currentTarget.select()} className={cn(fieldClass, "mt-3 text-[13px] text-muted", !g.isActive && "line-through opacity-60")} />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => onCopy(g.shareUrl)} className={gradientButton}><Ico name="link" className="size-4" />Copy link</button>
          <a href={g.shareUrl} target="_blank" rel="noopener noreferrer" className={quietButton}>Open</a>
        </div>
        <p className="m-0 mt-2 text-[12px] text-muted">Your client can pass the link on to family and friends.</p>
      </Group>

      <Group title="PIN and end date" icon="lock" hint={[g.pin ? "PIN set" : "", g.expiresAt ? "Ends" : ""].filter(Boolean).join(" · ") || "Open to anyone with the link"}>
        <PinField key={g.pin ?? ""} pin={g.pin} busy={busy} onSave={(pin) => onUpdate({ pin }, pin ? "PIN saved." : "PIN removed.")} />
        <div className="mt-4 border-t border-line pt-4">
          <label htmlFor="gallery-expiry" className="text-[13px] font-semibold">Link stops working after <span className="font-normal text-muted">(optional)</span></label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <input id="gallery-expiry" key={g.expiresAt ?? ""} type="date" min={new Date().toLocaleDateString("en-CA")} defaultValue={g.expiresAt ?? ""} onChange={(e) => e.target.value && onUpdate({ expires_at: e.target.value }, "Saved.")} className={cn(fieldClass, "w-auto")} />
            {g.expiresAt && <button type="button" disabled={busy} onClick={() => onUpdate({ expires_at: null }, "The link no longer expires.")} className={quietButton}>No end date</button>}
          </div>
          {g.isExpired && <p className="m-0 mt-2 text-[12px] font-semibold text-amber-600">This link has expired and nobody can open it. Pick a later day to open it again.</p>}
        </div>
      </Group>

      <Group title="Favourites" icon="heart" hint={g.allowFavourites ? (g.favouriteCount > 0 ? `${g.favouriteCount} picked` : "On") : "Off"}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold">Clients can heart pictures</span>
          <Switch on={g.allowFavourites} disabled={busy} label="Clients can heart pictures" onChange={(on) => onUpdate({ allow_favourites: on }, on ? "Hearts are on." : "Hearts are off. Existing picks are kept.")} />
        </div>
        <p className="m-0 mt-2 text-[12px] text-muted">Your client taps the heart on the pictures they love, and you see their picks here. Anyone with the link shares the same picks.</p>
      </Group>

      <Group title="Downloads" icon="download" hint={downloadLabel(g.download)} defaultOpen>
        <div role="radiogroup" aria-label="Download setting" className="space-y-2">
          {DOWNLOADS.map((d) => (
            <button key={d.key} type="button" role="radio" aria-checked={g.download === d.key} disabled={busy} onClick={() => g.download !== d.key && onUpdate({ download: d.key }, "Saved.")} className={cn("flex w-full items-start gap-3 rounded-[12px] border p-3 text-left disabled:opacity-60", g.download === d.key ? "border-brand-500 bg-brand-50" : "border-line-strong hover:border-ink/40")}>
              <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2", g.download === d.key ? "border-brand-500" : "border-line-strong")}>
                {g.download === d.key && <span className="size-2 rounded-full bg-brand-500" />}
              </span>
              <span>
                <span className="block text-[14px] font-bold">{d.label}</span>
                <span className="block text-[12px] text-muted">{d.hint}</span>
              </span>
            </button>
          ))}
        </div>
        {g.download !== "off" && <p className="m-0 mt-2 text-[12px] text-muted">Your client also gets a "Download all" button, which saves every picture in one zip.</p>}
      </Group>

      <div className="px-4 py-3.5">
        <button type="button" disabled={busy} onClick={onDelete} className="inline-flex items-center gap-2 text-[13px] font-semibold text-red-600 hover:underline disabled:opacity-50"><Ico name="trash" className="size-4" />Delete this project</button>
      </div>
    </Panel>
  );
}
