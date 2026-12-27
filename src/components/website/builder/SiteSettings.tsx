"use client";

import { useState } from "react";
import { COLOUR_FIELDS, SOCIAL_PLATFORMS, uploadSitePhoto, type MySite, type saveSite } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { DesignSwitcher } from "../DesignSwitcher";
import { FooterGroup } from "./FooterGroup";
import { NavGroup } from "./NavGroup";
import type { LogoSpec } from "@/lib/logo";
import { LogoBuilder } from "./LogoBuilder";
import { fieldClass, Group, Panel } from "./Group";

type Save = Parameters<typeof saveSite>[0];

/** What applies to the whole website: its look, the business details and the social links. Shown when no section is chosen. */
export function SiteSettings({ site, busy, focus, onSave, onSaveSocial, onSwitch, onUndo, onLogo, onFavicon }: { site: MySite; busy: boolean; focus?: { key: string; n: number } | null; onFavicon: (url: string | null) => Promise<void>; onSave: (input: Save, done?: string) => Promise<void>; onLogo: (url: string | null, spec?: LogoSpec | null, favicon?: string) => Promise<void>; onSaveSocial: (links: Record<string, string>) => Promise<void>; onSwitch: (key: string) => Promise<void>; onUndo: () => Promise<void> }) {
  return (
    <Panel>
      <div className="border-b border-line bg-brand-50 px-4 py-3.5">
        <h2 className="m-0 text-[17px] font-extrabold">Your website</h2>
        <p className="m-0 mt-0.5 text-[13px] text-muted">Choose a section on the left to change its words and photos.</p>
      </div>
      <Group title="Logo" icon="sparkle" hint={site.logoPath ? "Your logo is set" : "Make a logo for your website"} defaultOpen>
        <LogoGroup site={site} busy={busy} onLogo={onLogo} />
      </Group>
      <Group title="Browser icon" icon="sparkle" hint={site.faviconPath ? "Your own icon is set" : "Uses your logo"}>
        <FaviconGroup site={site} busy={busy} onFavicon={onFavicon} />
      </Group>
      <Group title="Look" icon="palette" hint="Design, light or dark, colours" defaultOpen>
        <LookGroup site={site} busy={busy} onSave={(input) => onSave(input)} onSwitch={onSwitch} onUndo={onUndo} />
      </Group>
      <Group title="Business details" icon="store" hint="Name, address, phone, hours">
        <DetailsForm site={site} busy={busy} onSave={(input) => onSave(input, "Saved.")} />
      </Group>
      {(
        <Group title="Menu" icon="pages" hint="Order, names, links, buttons" openSignal={focus?.key === "menu" ? focus.n : undefined}>
          <NavGroup site={site} busy={busy} onSave={(input) => onSave(input, "Menu saved.")} />
        </Group>
      )}
      <Group title="Footer" icon="text" hint="Colour, what shows, links" openSignal={focus?.key === "footer" ? focus.n : undefined}>
        <FooterGroup site={site} busy={busy} onSave={(input) => onSave(input, "Footer saved.")} />
      </Group>
      <Group title="Social links" icon="share" hint="Only the ones you fill in show">
        <SocialForm site={site} busy={busy} onSave={onSaveSocial} />
      </Group>
    </Panel>
  );
}

function LogoGroup({ site, busy, onLogo }: { site: MySite; busy: boolean; onLogo: (url: string | null, spec?: LogoSpec | null, favicon?: string) => Promise<void> }) {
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
        <p className="m-0 text-[13px] text-muted">No logo yet, so your website shows its name. Make one in a minute: pick an icon or a letter, a shape and colours.</p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" disabled={busy} onClick={() => setOpen("make")} className="inline-flex h-10 items-center justify-center rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
          {logo ? (site.logoSpec ? "Edit logo" : "Remake") : "Make my logo"}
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
      {open && <LogoBuilder title={site.title} logoUrl={logo} savedSpec={site.logoSpec} faviconSet={!!site.faviconPath} start={open} onSave={(url, spec, favicon) => onLogo(url, spec, favicon)} onRemove={() => onLogo(null)} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** The little square icon in the browser tab. It is the logo until the owner picks a separate one. */
function FaviconGroup({ site, busy, onFavicon }: { site: MySite; busy: boolean; onFavicon: (url: string | null) => Promise<void> }) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = site.faviconPath || site.logoPath;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setWorking(true);
    try {
      await onFavicon(await uploadSitePhoto(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The icon could not be saved. Please try again.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-3 rounded-[12px] border border-line bg-white p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shown || "/icon.svg"} alt="" className="size-10 shrink-0 rounded-[8px] border border-line object-contain" />
        <p className="m-0 text-[13px] text-muted">
          {site.faviconPath ? "Visitors see this icon in their browser tab and on their phone's home screen." : site.logoPath ? "Your logo shows in the browser tab. A wide logo looks small there, so a square icon is better." : "Until you add a logo or an icon, the Rezlify icon shows."}
        </p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className={cn("inline-flex h-10 cursor-pointer items-center justify-center rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3", (busy || working) && "pointer-events-none opacity-50")}>
          {working ? "Saving…" : site.faviconPath ? "Change icon" : "Upload an icon"}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" disabled={busy || working} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {site.faviconPath && (
          <button type="button" disabled={busy || working} onClick={() => void onFavicon(null)} className="inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong text-sm font-semibold hover:border-ink/40 disabled:opacity-50">
            Use my logo
          </button>
        )}
      </div>
      {error && <p className="m-0 mt-2 text-[13px] text-red-600" role="alert">{error}</p>}
      <p className="m-0 mt-2 text-[12px] text-muted">Use a square picture, at least 192 by 192 pixels.</p>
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

      {(site.templateKey === "hearth" || site.templateKey === "cornerstone" || site.templateKey === "lumen" || site.templateKey === "beacon" || site.templateKey === "shelf") && (
        <div>
          <p className="m-0 text-sm font-semibold">Film grain</p>
          <p className="m-0 text-[13px] text-muted">A fine texture behind the whole page. It never covers your words or photos.</p>
          <div className="mt-1.5 inline-flex rounded-[12px] border border-line-strong p-1">
            {([["off", "Off"], ["subtle", "Subtle"], ["film", "Film"]] as const).map(([value, label]) => (
              <button key={value} type="button" disabled={busy} aria-pressed={(site.grain ?? "subtle") === value} onClick={() => void onSave({ grain: value })} className={cn("h-9 rounded-[9px] px-4 text-sm font-semibold", (site.grain ?? "subtle") === value ? "bg-ink text-white" : "text-muted hover:text-ink")}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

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
  // An address is small letters, numbers and dashes, so it is tidied as it is typed.
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: key === "name" ? e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") : e.target.value });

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
          <input className={cn(fieldClass, "mt-1")} value={form[key]} placeholder={placeholder} onChange={set(key)} {...(key === "name" ? { maxLength: 30, autoCapitalize: "none", spellCheck: false } : {})} />
          {key === "name" && (
            <span className="mt-1 block text-[12px] text-muted">
              It changes as soon as you save. {site.publishedAt ? "Your old address will keep forwarding visitors here." : "Change it to anything that is free."}
              {site.oldNames?.length ? ` Also forwarding: ${site.oldNames.map((n) => `${n}.rezlify.com`).join(", ")}.` : ""}
            </span>
          )}
        </label>
      ))}
      <button type="submit" data-save="form" disabled={busy || form.title.trim().length < 2} className="h-10 w-full rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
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
      <button type="submit" data-save="form" disabled={busy} className="h-10 w-full rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
        Save
      </button>
    </form>
  );
}
