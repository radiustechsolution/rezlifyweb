"use client";

/* eslint-disable @next/next/no-img-element -- previews of their own uploads */

import { useId, useMemo, useState } from "react";
import { BRAND_ICON_GROUPS, BRAND_ICONS } from "@/lib/brand-icons";
import { brandOf, MARK_FONTS, MARK_SHAPES, markFontStyle, markSvg, type BrandMark, type IconType, type LogoType, type MarkShape, type SiteBrand } from "@/lib/brand-mark";
import { SiteError, uploadSitePhoto } from "@/lib/sites";
import { cn } from "@/lib/utils";

/**
 * The builder's "Logo, name and tab icon": use the business photo, upload a logo, or make one from
 * letters or an icon on a colour and in a shape (like icon.kitchen). Also the name at the top of
 * the page (their own wording, or hidden) and the browser-tab icon.
 */

const label = "mb-1.5 block text-sm font-semibold";
const field = "h-11 w-full rounded-[10px] border border-line-strong bg-card px-3.5 text-[15px] focus:border-ink/40 focus:outline-none";
const HEX = /^#[0-9A-Fa-f]{6}$/;

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { key: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-lg bg-sand p-1">
      {options.map((o) => (
        <button key={o.key} type="button" onClick={() => onChange(o.key)} className={cn("h-8 flex-1 rounded-md px-2 text-[13px] font-semibold", value === o.key ? "bg-card text-ink shadow-[var(--shadow-card)]" : "text-muted hover:text-ink")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** The made icon, drawn the way the page will draw it. */
export function MarkPreview({ mark, accent, size, className }: { mark: BrandMark; accent: string; size: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return <span className={cn("block shrink-0 [&>svg]:h-full [&>svg]:w-full", className)} style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: markSvg(mark, accent, { id }) }} />;
}

/** Their colours plus any colour code. "Page colour" (null) follows the colour picked for the page. */
function ColourRow({ value, onChange, colors, allowAuto, autoLabel, extra = [] }: { value: string | null; onChange: (v: string | null) => void; colors: string[]; allowAuto: boolean; autoLabel: string; extra?: string[] }) {
  const [code, setCode] = useState(value ?? "");
  const all = [...extra, ...colors.filter((c) => !extra.includes(c))];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5">
        {allowAuto ? (
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setCode("");
            }}
            className={cn("h-8 rounded-full border px-3 text-xs font-semibold", value === null ? "border-ink bg-ink text-white" : "border-line-strong text-ink hover:border-ink/40")}>
            {autoLabel}
          </button>
        ) : null}
        {all.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => {
              onChange(hex);
              setCode(hex);
            }}
            aria-label={hex}
            className={cn("h-7 w-7 rounded-full ring-1 ring-black/10", value?.toUpperCase() === hex.toUpperCase() && "ring-2 ring-ink ring-offset-2")}
            style={{ background: hex }}
          />
        ))}
        <label className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)] ring-1 ring-black/10" title="Any colour">
          <input
            type="color"
            value={value && HEX.test(value) ? value : "#000000"}
            onChange={(e) => {
              onChange(e.target.value.toUpperCase());
              setCode(e.target.value.toUpperCase());
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      </div>
      <input
        value={code}
        onChange={(e) => {
          const v = e.target.value.trim();
          setCode(v);
          const hex = v.startsWith("#") ? v : `#${v}`;
          if (HEX.test(hex)) onChange(hex.toUpperCase());
        }}
        placeholder="Colour code, e.g. #F68B1E"
        maxLength={7}
        className={cn(field, "mt-2 h-9 font-mono text-sm")}
      />
    </div>
  );
}

function ShapeIcon({ shape }: { shape: MarkShape }) {
  const d = shape === "circle" ? "rounded-full" : shape === "square" ? "rounded-none" : shape === "squircle" ? "rounded-[38%]" : "rounded-[22%]";
  return <span className={cn("block h-6 w-6 bg-ink/80", d)} />;
}

function Maker({ mark, set, accent, colors }: { mark: BrandMark; set: (patch: Partial<BrandMark>) => void; accent: string; colors: string[] }) {
  const [group, setGroup] = useState<string>("All");
  const [q, setQ] = useState("");
  const icons = useMemo(() => {
    const term = q.trim().toLowerCase();
    return Object.entries(BRAND_ICONS).filter(([name, v]) => (group === "All" || v.group === group) && (!term || name.includes(term) || v.group.toLowerCase().includes(term)));
  }, [group, q]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-xl bg-[repeating-conic-gradient(#F1F1F3_0_25%,#FFFFFF_0_50%)] bg-[length:16px_16px] p-4 ring-1 ring-line">
        <MarkPreview mark={mark} accent={accent} size={88} />
        <div className="flex flex-col gap-2">
          <MarkPreview mark={mark} accent={accent} size={44} />
          <MarkPreview mark={mark} accent={accent} size={24} />
        </div>
      </div>

      <Segmented value={mark.kind} options={[{ key: "text", label: "Letters" }, { key: "icon", label: "Icon" }]} onChange={(kind) => set({ kind })} />

      {mark.kind === "text" ? (
        <div className="space-y-2">
          <input value={mark.text} maxLength={3} onChange={(e) => set({ text: e.target.value.replace(/[^\p{L}\p{N}&+]/gu, "").slice(0, 3) })} placeholder="1 to 3 letters" className={cn(field, "text-center text-lg font-bold uppercase tracking-widest")} />
          <div className="grid grid-cols-4 gap-1.5">
            {MARK_FONTS.map((f) => (
              <button key={f.key} type="button" onClick={() => set({ font: f.key })} className={cn("rounded-lg border py-1.5 text-center", mark.font === f.key ? "border-ink bg-sand" : "border-line hover:border-ink/30")}>
                <span className="block text-lg leading-6" style={markFontStyle(f.key)}>
                  Aa
                </span>
                <span className="block text-[10px] font-semibold text-muted">{f.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search icons: phone, cake, car…" className={cn(field, "h-10 text-sm")} />
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {["All", ...BRAND_ICON_GROUPS].map((g) => (
              <button key={g} type="button" onClick={() => setGroup(g)} className={cn("h-7 shrink-0 rounded-full border px-3 text-xs font-semibold", group === g ? "border-ink bg-ink text-white" : "border-line text-ink hover:border-ink/30")}>
                {g}
              </button>
            ))}
          </div>
          <div className="grid max-h-56 grid-cols-6 gap-1.5 overflow-y-auto rounded-xl border border-line p-1.5">
            {icons.map(([name, v]) => (
              <button
                key={name}
                type="button"
                title={name.replace(/-/g, " ")}
                onClick={() => set({ icon: name })}
                className={cn("flex aspect-square items-center justify-center rounded-lg", mark.icon === name ? "bg-ink text-white" : "text-ink hover:bg-sand")}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden dangerouslySetInnerHTML={{ __html: v.svg }} />
              </button>
            ))}
            {icons.length === 0 ? <p className="col-span-6 py-6 text-center text-xs text-muted">No icons match.</p> : null}
          </div>
        </div>
      )}

      <div>
        <span className={label}>Background</span>
        <Segmented value={mark.bg} options={[{ key: "solid", label: "Colour" }, { key: "gradient", label: "Gradient" }, { key: "none", label: "None" }]} onChange={(bg) => set({ bg })} />
        <div className="mt-2.5">
          <ColourRow value={mark.color} onChange={(color) => set({ color })} colors={colors} allowAuto autoLabel="Page colour" />
        </div>
        {mark.bg === "gradient" ? (
          <div className="mt-3">
            <span className="mb-1.5 block text-xs font-semibold text-muted">Blends into</span>
            <ColourRow value={mark.color2} onChange={(color2) => set({ color2 })} colors={colors} allowAuto autoLabel="Darker shade" />
          </div>
        ) : null}
      </div>

      <div>
        <span className={label}>{mark.kind === "text" ? "Letter colour" : "Icon colour"}</span>
        <ColourRow value={mark.fg} onChange={(fg) => set({ fg })} colors={colors} allowAuto autoLabel="Automatic" extra={["#FFFFFF", "#0F0F10"]} />
      </div>

      {mark.bg !== "none" ? (
        <div>
          <span className={label}>Shape</span>
          <div className="grid grid-cols-4 gap-1.5">
            {MARK_SHAPES.map((s) => (
              <button key={s.key} type="button" onClick={() => set({ shape: s.key })} className={cn("flex flex-col items-center gap-1 rounded-lg border py-2", mark.shape === s.key ? "border-ink bg-sand" : "border-line hover:border-ink/30")}>
                <ShapeIcon shape={s.key} />
                <span className="text-[10px] font-semibold text-muted">{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <span className={cn(label, "flex items-center justify-between")}>
          Size <span className="text-xs font-medium text-muted">{mark.scale}%</span>
        </span>
        <input type="range" min={40} max={90} step={1} value={mark.scale} onChange={(e) => set({ scale: Number(e.target.value) })} className="w-full accent-ink" />
      </div>
    </div>
  );
}

function Upload({ url, busy, text, onFile, square = false }: { url: string | null | undefined; busy: boolean; text: string; onFile: (f: File | undefined) => void; square?: boolean }) {
  return (
    <label className={cn("flex cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-[repeating-conic-gradient(#F1F1F3_0_25%,#FFFFFF_0_50%)] bg-[length:16px_16px] px-4 text-center text-xs font-semibold text-muted ring-1 ring-line", square ? "h-24 w-24" : "h-24")}>
      {url ? <img src={url} alt="" className={cn("max-h-16 max-w-full object-contain", square && "h-16 w-16 object-cover")} /> : busy ? "Uploading…" : text}
      <input type="file" accept="image/png,image/webp,image/jpeg" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
    </label>
  );
}

export function LogoMaker({
  value,
  onChange,
  shopName,
  shopPhoto,
  accent,
  colors,
}: {
  value: Partial<SiteBrand> | undefined;
  onChange: (brand: SiteBrand) => void;
  shopName: string;
  shopPhoto: string | null;
  accent: string;
  colors: string[];
}) {
  const brand = brandOf(value, shopName);
  const [uploading, setUploading] = useState<"logo" | "favicon" | null>(null);
  const [error, setError] = useState("");
  const set = (patch: Partial<SiteBrand>) => onChange({ ...brand, ...patch });
  const setMark = (patch: Partial<BrandMark>) => set({ mark: { ...brand.mark, ...patch } });
  const name = brand.name ?? shopName;

  async function upload(which: "logo" | "favicon", file: File | undefined) {
    if (!file) return;
    setUploading(which);
    setError("");
    try {
      const up = await uploadSitePhoto(file, which === "favicon" ? "icon" : "photo");
      set(which === "logo" ? { logo: up.path, logoUrl: up.url, logoType: "upload" } : { favicon: up.path, faviconUrl: up.url, iconType: "upload" });
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "We couldn't upload that picture.");
    } finally {
      setUploading(null);
    }
  }

  // Whether a logo will show at all (else the name has to).
  const hasLogo = brand.logoType === "mark" || (brand.logoType === "upload" && Boolean(brand.logoUrl)) || (brand.logoType === "shop" && Boolean(shopPhoto));
  // The tab icon in use.
  const tabUsesMark = brand.iconType === "mark" || (brand.iconType === "auto" && brand.logoType === "mark");
  const letterMark: BrandMark = { ...brand.mark, kind: "text", text: (shopName.trim().charAt(0) || "R").toUpperCase(), font: "sans", bg: "solid", color: null, color2: null, fg: null, shape: "rounded", scale: 62 };

  return (
    <div className="space-y-5">
      <div>
        <span className={label}>Logo</span>
        <Segmented<LogoType>
          value={brand.logoType}
          options={[
            { key: "shop", label: "Business photo" },
            { key: "mark", label: "Make one" },
            { key: "upload", label: "Upload" },
          ]}
          onChange={(logoType) => set({ logoType })}
        />
        <div className="mt-3">
          {brand.logoType === "shop" ? (
            <p className="flex items-center gap-3 rounded-xl border border-line p-3 text-xs text-muted">
              {shopPhoto ? <img src={shopPhoto} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" /> : null}
              {shopPhoto ? "Your business page photo, in a small circle." : "Your business page has no photo, so only the name shows. Make a logo or upload one instead."}
            </p>
          ) : brand.logoType === "upload" ? (
            <div>
              <Upload url={brand.logoUrl} busy={uploading === "logo"} text="Tap to upload your logo" onFile={(f) => void upload("logo", f)} />
              <p className="mt-2 text-[11px] text-muted">A PNG with a clear background looks best.</p>
            </div>
          ) : (
            <Maker mark={brand.mark} set={setMark} accent={accent} colors={colors} />
          )}
        </div>
      </div>

      <div>
        <span className={label}>Name at the top</span>
        <input value={brand.name ?? ""} maxLength={40} onChange={(e) => set({ name: e.target.value || null })} placeholder={shopName || "Your business name"} className={field} />
        <p className="mt-1.5 text-[11px] text-muted">Leave empty to use your business name. Also used at the bottom of the page.</p>
        <label className={cn("mt-2.5 flex items-center gap-2 text-sm", !hasLogo && "opacity-50")}>
          <input type="checkbox" disabled={!hasLogo} checked={brand.showName || !hasLogo} onChange={(e) => set({ showName: e.target.checked })} className="h-4 w-4 accent-ink" />
          Show the name beside the logo
        </label>
        {!hasLogo ? <p className="mt-1 text-[11px] text-muted">The name always shows when there&apos;s no logo.</p> : null}

        {/* How the top of the page will look. */}
        <div className="mt-3 flex h-14 items-center gap-2.5 rounded-xl border border-line bg-white px-3.5">
          {brand.logoType === "mark" ? (
            <MarkPreview mark={brand.mark} accent={accent} size={32} />
          ) : brand.logoType === "upload" && brand.logoUrl ? (
            <img src={brand.logoUrl} alt="" className="h-8 w-auto max-w-[120px] object-contain" />
          ) : brand.logoType === "shop" && shopPhoto ? (
            <img src={shopPhoto} alt="" className="h-8 w-8 rounded-full object-cover" />
          ) : null}
          {brand.showName || !hasLogo ? (
            <span className="truncate text-[15px] font-extrabold tracking-tight" style={brand.logoType === "mark" && brand.mark.kind === "text" && brand.mark.font !== "sans" ? markFontStyle(brand.mark.font) : undefined}>
              {name || "Your business"}
            </span>
          ) : null}
        </div>
      </div>

      <div>
        <span className={label}>Tab icon</span>
        <Segmented<IconType>
          value={brand.iconType}
          options={[
            { key: "auto", label: "Automatic" },
            { key: "mark", label: "Made icon" },
            { key: "upload", label: "Upload" },
          ]}
          onChange={(iconType) => set({ iconType })}
        />
        <div className="mt-3 flex items-center gap-3">
          <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-t-lg bg-sand px-3 ring-1 ring-line">
            {brand.iconType === "upload" && brand.faviconUrl ? (
              <img src={brand.faviconUrl} alt="" className="h-4 w-4 shrink-0 rounded-[3px] object-cover" />
            ) : tabUsesMark ? (
              <MarkPreview mark={brand.mark} accent={accent} size={16} />
            ) : shopPhoto ? (
              <img src={shopPhoto} alt="" className="h-4 w-4 shrink-0 rounded-[3px] object-cover" />
            ) : (
              <MarkPreview mark={letterMark} accent={accent} size={16} />
            )}
            <span className="truncate text-xs font-medium">{name || "Your business"}</span>
          </div>
          {brand.iconType === "upload" ? <Upload url={null} busy={uploading === "favicon"} text={brand.favicon ? "Change" : "Upload"} onFile={(f) => void upload("favicon", f)} square /> : null}
        </div>
        <p className="mt-2 text-[11px] text-muted">
          {brand.iconType === "auto"
            ? brand.logoType === "mark"
              ? "Uses the logo you made."
              : shopPhoto
                ? "Uses your business photo. Choose Made icon to use the icon above instead."
                : "Uses your first letter on your colour."
            : brand.iconType === "mark"
              ? brand.logoType === "mark"
                ? "Uses the logo you made."
                : "Make your tab icon below."
              : "A square picture works best. It's also used on phone home screens."}
        </p>
        {brand.iconType === "mark" && brand.logoType !== "mark" ? (
          <div className="mt-3">
            <Maker mark={brand.mark} set={setMark} accent={accent} colors={colors} />
          </div>
        ) : null}
      </div>
      {error ? <p className="text-xs text-danger-600">{error}</p> : null}
    </div>
  );
}
