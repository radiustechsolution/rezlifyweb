"use client";

import { useState } from "react";
import { COLOUR_FIELDS, SOCIAL_PLATFORMS, type MySite, type saveSite } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { DesignSwitcher } from "../DesignSwitcher";
import { FooterGroup } from "./FooterGroup";
import { LogoBuilder } from "./LogoBuilder";
import { fieldClass, Group, Panel } from "./Group";

type Save = Parameters<typeof saveSite>[0];

/** What applies to the whole website: its look, the business details and the social links. Shown when no section is chosen. */
export function SiteSettings({ site, busy, onSave, onSaveSocial, onSwitch, onUndo, onLogo }: { site: MySite; busy: boolean; onSave: (input: Save, done?: string) => Promise<void>; onLogo: (url: string | null) => Promise<void>; onSaveSocial: (links: Record<string, string>) => Promise<void>; onSwitch: (key: string) => Promise<void>; onUndo: () => Promise<void> }) {
  return (
    <Panel>
      <div className="border-b border-line bg-brand-50 px-4 py-3.5">
        <h2 className="m-0 text-[17px] font-extrabold">Your website</h2>
        <p className="m-0 mt-0.5 text-[13px] text-muted">Choose a section on the left to change its words and photos.</p>
      </div>
      <Group title="Logo" icon="sparkle" hint={site.logoPath ? "Your logo is set" : "Make a logo for your website"} defaultOpen>
        <LogoGroup site={site} busy={busy} onLogo={onLogo} />
      </Group>
      <Group title="Look" icon="palette" hint="Design, light or dark, colours" defaultOpen>
        <LookGroup site={site} busy={busy} onSave={(input) => onSave(input)} onSwitch={onSwitch} onUndo={onUndo} />
      </Group>
      <Group title="Business details" icon="store" hint="Name, address, phone, hours">
        <DetailsForm site={site} busy={busy} onSave={(input) => onSave(input, "Saved.")} />
      </Group>
      <Group title="Footer" icon="text" hint="Colour, what shows, links">
        <FooterGroup site={site} busy={busy} onSave={(input) => onSave(input, "Footer saved.")} />
      </Group>
      <Group title="Social links" icon="share" hint="Only the ones you fill in show">
        <SocialForm site={site} busy={busy} onSave={onSaveSocial} />
      </Group>
    </Panel>
  );
}

function LogoGroup({ site, busy, onLogo }: { site: MySite; busy: boolean; onLogo: (url: string | null) => Promise<void> }) {
  const [open, setOpen] = useState<"make" | "upload" | null>(null);
  const logo = site.logoPath;
  return (
    <div>
      {logo ? (
        <div className="flex items-center justify-center rounded-[12px] border border-line bg-white p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="Your logo" className="max-h-16 w-auto max-w-full" />
        </div>
      ) : (
        <p className="m-0 text-[13px] text-muted">No logo yet, so your website shows its name. Make one in a minute: pick an icon, colours and letters.</p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" disabled={busy} onClick={() => setOpen("make")} className="inline-flex h-10 items-center justify-center rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
          {logo ? "Remake" : "Make my logo"}
        </button>
        <button type="button" disabled={busy} onClick={() => setOpen("upload")} className="inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong text-sm font-semibold hover:border-ink/40 disabled:opacity-50">
          Upload my own
        </button>
      </div>
      {logo && (
        <button type="button" disabled={busy} onClick={() => window.confirm("Remove your logo? Your website goes back to showing its name.") && void onLogo(null)} className="mt-2.5 text-[13px] font-semibold text-red-600 hover:underline disabled:opacity-50">
          Remove my logo
        </button>
      )}
      {open && <LogoBuilder title={site.title} hasLogo={!!logo} start={open} onSave={(url) => onLogo(url)} onRemove={() => onLogo(null)} onClose={() => setOpen(null)} />}
    </div>
  );
}

function LookGroup({ site, busy, onSave, onSwitch, onUndo }: { site: MySite; busy: boolean; onSave: (input: Save) => Promise<void>; onSwitch: (key: string) => Promise<void>; onUndo: () => Promise<void> }) {
  return (
    <div className="space-y-5">
      <DesignSwitcher site={site} busy={busy} onSwitch={onSwitch} onUndo={onUndo} />

      <div>
        <p className="m-0 text-sm font-semibold">Your website: light or dark</p>
        <div className="mt-1.5 inline-flex rounded-[12px] border border-line-strong p-1">
          {(["light", "dark"] as const).map((m) => (
            <button key={m} type="button" disabled={busy} aria-pressed={site.mode === m} onClick={() => void onSave({ mode: m })} className={cn("h-9 rounded-[9px] px-4 text-sm font-semibold capitalize", site.mode === m ? "bg-ink text-white" : "text-muted hover:text-ink")}>
              {m}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="m-0 text-sm font-semibold">Colours</p>
        <p className="m-0 text-[13px] text-muted">Leave a colour alone to keep the design&apos;s own.</p>
        <ul className="m-0 mt-2 list-none space-y-2 p-0">
          {COLOUR_FIELDS.map((c) => {
            const value = site.colors[c.key];
            return (
              <li key={c.key} className="flex items-center justify-between gap-2">
                <span className="text-[13px]">{c.label}</span>
                <span className="flex items-center gap-2">
                  {value && (
                    <button type="button" disabled={busy} className="text-[12px] font-semibold text-muted hover:text-ink" onClick={() => void onSave({ colors: Object.fromEntries(Object.entries(site.colors).filter(([k]) => k !== c.key)) })}>
                      Reset
                    </button>
                  )}
                  <input type="color" aria-label={c.label} value={value ?? "#888888"} disabled={busy} onChange={(e) => void onSave({ colors: { ...site.colors, [c.key]: e.target.value.toUpperCase() } })} className="size-8 cursor-pointer rounded-[8px] border border-line-strong bg-card p-0.5" />
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function DetailsForm({ site, busy, onSave }: { site: MySite; busy: boolean; onSave: (input: Save) => Promise<void> }) {
  const [form, setForm] = useState({
    title: site.title,
    tagline: site.tagline ?? "",
    name: site.name ?? "",
    phone: site.contact.phone ?? "",
    whatsapp: site.contact.whatsapp ?? "",
    email: site.contact.email ?? "",
    address: site.contact.address ?? "",
    hours: site.contact.hours ?? "",
  });
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave({
          title: form.title.trim(),
          tagline: form.tagline.trim() || null,
          name: form.name.trim() || null,
          contact: { phone: form.phone, whatsapp: form.whatsapp, email: form.email, address: form.address, hours: form.hours },
        });
      }}
    >
      {([
        ["title", "Business name", ""],
        ["tagline", "One line about you", "What you do, in a few words"],
        ["name", "Website address (.rezlify.com)", "gracechapel"],
        ["phone", "Phone", "0803 123 4567"],
        ["whatsapp", "WhatsApp", "0803 123 4567"],
        ["email", "Email", ""],
        ["address", "Address", ""],
        ["hours", "Opening hours", "Mon–Sat, 8am–6pm"],
      ] as const).map(([key, label, placeholder]) => (
        <label key={key} className="block">
          <span className="text-[13px] font-semibold">{label}</span>
          <input className={cn(fieldClass, "mt-1")} value={form[key]} placeholder={placeholder} onChange={set(key)} />
        </label>
      ))}
      <button type="submit" disabled={busy || form.title.trim().length < 2} className="h-10 w-full rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
        Save
      </button>
    </form>
  );
}

function SocialForm({ site, busy, onSave }: { site: MySite; busy: boolean; onSave: (links: Record<string, string>) => Promise<void> }) {
  const [links, setLinks] = useState<Record<string, string>>(() => Object.fromEntries(site.social.map((s) => [s.platform, s.url])));

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave(links);
      }}
    >
      {SOCIAL_PLATFORMS.map((p) => (
        <label key={p.key} className="block">
          <span className="text-[13px] font-semibold">{p.label}</span>
          <input className={cn(fieldClass, "mt-1")} value={links[p.key] ?? ""} placeholder={p.hint} autoCapitalize="none" onChange={(e) => setLinks({ ...links, [p.key]: e.target.value })} />
        </label>
      ))}
      <button type="submit" disabled={busy} className="h-10 w-full rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
        Save
      </button>
    </form>
  );
}
