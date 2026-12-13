"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import { fetchMySite, type MySite } from "@/lib/site-builder";
import { addGallery, checkGalleryPack, deleteGallery, deleteGalleryPhoto, fetchGalleries, saveGallery, type Gallery, type GalleryInput, type UploadedPhoto } from "@/lib/site-galleries";
import { BuilderLoading } from "./builder/BuilderLoading";
import { fieldClass, Panel } from "./builder/Group";
import { Ico } from "./builder/icons";
import { AddRoom } from "./gallery/AddRoom";
import { CapacityRing, GalleryStyles, PhotoTile, UploadTile } from "./gallery/Tiles";
import { ProjectSettings } from "./gallery/ProjectSettings";
import { useGalleryUploads, type Batch } from "./gallery/useGalleryUploads";

type View = "projects" | "pictures" | "settings";
type Theme = "light" | "dark";

/** What the server now says about a project, keeping the device copies of pictures that are still settling in. */
function withPreviews(old: Gallery, next: Gallery): Gallery {
  const previews = new Map(old.photos.filter((p) => p.preview).map((p) => [p.id, p.preview as string]));
  return { ...next, photos: next.photos.map((p) => (previews.has(p.id) ? { ...p, preview: previews.get(p.id) } : p)) };
}

/** The same key the builder uses, so light or dark carries over between its sections. */
const THEME_KEY = "rz_builder_theme";

function startTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

const MANAGE = [
  ["Studio home", "/studio"],
  ["Website", "/account/website"],
  ["Orders", "/account/website/orders"],
  ["Enquiries", "/account/website/enquiries"],
  ["Earnings", "/account/website/earnings"],
  ["Products", "/account/website/products"],
  ["Galleries", "/account/website/galleries"],
  ["Audio", "/account/website/audio"],
  ["Books", "/account/website/books"],
] as const;

const gradientButton = "inline-flex h-10 items-center justify-center gap-2 rounded-[12px] bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-50";
const iconButton = "flex size-10 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand";

function day(date: string | null) {
  if (!date) return "";
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

const pictures = (n: number) => `${n} ${n === 1 ? "picture" : "pictures"}`;

/** Client galleries, as another section of the website builder: projects on the left, pictures in the middle, settings on the right. */
export function GalleriesWorkspace() {
  const session = useSessionStatus();
  const [site, setSite] = useState<MySite | null | undefined>(undefined);
  const [galleries, setGalleries] = useState<Gallery[] | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState<Theme>(startTheme);
  const [view, setView] = useState<View>("projects");
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [dragging, setDragging] = useState(false);
  const [recap, setRecap] = useState<Batch | null>(null);
  const [onlyFavourites, setOnlyFavourites] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);
  const [waitingPack, setWaitingPack] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const recapTimer = useRef<number | undefined>(undefined);

  const uploads = useGalleryUploads({
    onUploaded: (galleryId, photo: UploadedPhoto, preview) => {
      setGalleries((list) =>
        list && list.map((g) => (g.id === galleryId ? { ...g, photos: [...g.photos, { id: photo.id, url: photo.url, width: photo.width, height: photo.height, favourite: false, name: photo.name, preview }], photoCount: photo.photoCount, cover: g.cover ?? photo.url } : g)),
      );
    },
    onFinished: (summary) => {
      setRecap(summary);
      window.clearTimeout(recapTimer.current);
      recapTimer.current = window.setTimeout(() => setRecap(null), 3500);
      const parts = [summary.done > 0 ? `${pictures(summary.done)} added.` : "", summary.failed > 0 ? `${summary.failed} did not send.` : "", summary.shrunk > 0 ? `${summary.shrunk} sent at web size because the original was too large for our server.` : ""];
      say(parts.filter(Boolean).join(" "));
    },
  });

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/account/website/galleries")}`);
    if (session !== "authenticated") return;
    let live = true;
    Promise.all([fetchMySite(), fetchGalleries()])
      .then(([mine, list]) => {
        if (!live) return;
        setSite(mine);
        setGalleries(list);
        setSelectedId(list[0]?.id ?? null);
        setCreating(list.length === 0);
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load your galleries."));
    return () => {
      live = false;
    };
  }, [session]);

  // Back from paying for more room (the address carries ?pack=GP-...): confirm it with Paystack and show the new size.
  useEffect(() => {
    if (session !== "authenticated" || galleries === null) return;
    const reference = new URLSearchParams(window.location.search).get("pack");
    if (!reference || !/^GP-[A-Z0-9]{12}$/.test(reference)) return;
    let live = true;
    checkGalleryPack(reference)
      .then((result) => {
        if (!live) return;
        if (result.paid && result.gallery) {
          const paidFor = result.gallery;
          window.history.replaceState(null, "", window.location.pathname);
          setWaitingPack(null);
          setGalleries((list) => list && list.map((g) => (g.id === paidFor.id ? withPreviews(g, paidFor) : g)));
          setSelectedId(paidFor.id);
          setView("pictures");
          say(`Done. ${paidFor.title} now holds ${paidFor.photoLimit} pictures.`);
        } else {
          setWaitingPack(reference);
        }
      })
      .catch(() => live && setWaitingPack(reference));
    return () => {
      live = false;
    };
    // Runs once, when the projects have loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, galleries === null]);

  async function recheckPack() {
    if (!waitingPack) return;
    try {
      const result = await checkGalleryPack(waitingPack);
      if (result.paid && result.gallery) {
        const paidFor = result.gallery;
        window.history.replaceState(null, "", window.location.pathname);
        setWaitingPack(null);
        setGalleries((list) => list && list.map((g) => (g.id === paidFor.id ? withPreviews(g, paidFor) : g)));
        setSelectedId(paidFor.id);
        say(`Done. ${paidFor.title} now holds ${paidFor.photoLimit} pictures.`);
      } else {
        say("Paystack has not told us about the payment yet. Wait a minute and check again.");
      }
    } catch (e) {
      say(e instanceof Error ? e.message : "We couldn't check the payment. Please try again.");
    }
  }

  // The client hearts pictures while this page sits open, so look again whenever the photographer comes back to it.
  const sending = uploads.busy;
  useEffect(() => {
    if (session !== "authenticated" || sending) return;
    function refresh() {
      if (document.visibilityState !== "visible") return;
      fetchGalleries()
        .then((fresh) => setGalleries((cur) => cur && cur.map((g) => { const n = fresh.find((x) => x.id === g.id); return n ? withPreviews(g, n) : g; })))
        .catch(() => undefined);
    }
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [session, sending]);

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // The choice just won't be remembered.
    }
  }

  function say(message: string) {
    if (!message) return;
    setNotice(message);
    window.setTimeout(() => setNotice((now) => (now === message ? "" : now)), 5000);
  }

  /** Shows what the server says a project now looks like, keeping the device copies of pictures that are still settling in. */
  function replace(next: Gallery) {
    setGalleries((list) =>
      list &&
      list.map((g) => (g.id === next.id ? withPreviews(g, next) : g)),
    );
  }

  /** One picture's saved copy has loaded: the device copy is no longer needed. */
  function settled(galleryId: number, photoId: number, preview: string) {
    URL.revokeObjectURL(preview);
    setGalleries((list) => list && list.map((g) => (g.id === galleryId ? { ...g, photos: g.photos.map((p) => (p.id === photoId ? { ...p, preview: undefined } : p)) } : g)));
  }

  async function update(g: Gallery, input: GalleryInput, done?: string) {
    setBusy(true);
    try {
      replace(await saveGallery(g.id, input));
      if (done) say(done);
    } catch (e) {
      say(e instanceof Error ? e.message : "That did not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      const made = await addGallery({ title: title.trim(), ...(date ? { event_date: date } : {}) });
      setGalleries((list) => [made, ...(list ?? [])]);
      setSelectedId(made.id);
      setTitle("");
      setDate("");
      setCreating(false);
      setView("pictures");
    } catch (err) {
      say(err instanceof Error ? err.message : "We couldn't start that project.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(g: Gallery) {
    if (!window.confirm(`Delete "${g.title}" and its ${pictures(g.photoCount)}? The link stops working and this cannot be undone.`)) return;
    setBusy(true);
    try {
      await deleteGallery(g.id);
      const rest = (galleries ?? []).filter((x) => x.id !== g.id);
      setGalleries(rest);
      setSelectedId(rest[0]?.id ?? null);
      setCreating(rest.length === 0);
      setView("projects");
    } catch (err) {
      say(err instanceof Error ? err.message : "We couldn't delete that. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto(g: Gallery, photoId: number) {
    setBusy(true);
    try {
      replace(await deleteGalleryPhoto(g.id, photoId));
    } catch (err) {
      say(err instanceof Error ? err.message : "We couldn't remove that picture.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string, done = "Link copied. Send it to your client.") {
    try {
      await navigator.clipboard.writeText(text);
      say(done);
    } catch {
      window.prompt("Copy this:", text);
    }
  }

  function choose(id: number) {
    setSelectedId(id);
    setOnlyFavourites(false);
    setView("pictures");
  }

  function addFiles(g: Gallery, files: File[]) {
    if (files.length === 0) return;
    say(uploads.add(g, files).join(" "));
  }

  if (error) return <p className="p-6 text-center text-sm text-muted">{error}</p>;
  if (session === "guest") return null;
  if (site === undefined || galleries === null) return <BuilderLoading label="Opening your galleries…" />;

  const selected = galleries.find((g) => g.id === selectedId) ?? null;
  const mine = selected ? uploads.items.filter((i) => i.galleryId === selected.id) : [];
  const inFlight = mine.filter((i) => i.state !== "failed").length;
  const room = selected ? Math.max(0, selected.photoLimit - selected.photoCount - inFlight) : 0;
  const picked = selected ? selected.photos.filter((p) => p.favourite) : [];
  const filtering = onlyFavourites && picked.length > 0;
  const total = galleries.reduce((sum, g) => sum + g.photoCount, 0);
  const strip = uploads.batch.total > 0 && (uploads.busy || recap !== null);
  const percent = Math.round(uploads.overall * 100);

  return (
    <div
      className={cn("flex h-dvh flex-col gap-2 overflow-hidden bg-sand p-2 text-ink sm:gap-3 sm:p-3", theme === "dark" && "builder-dark")}
      onDragOver={(e) => {
        if (selected && e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (selected) {
          setView("pictures");
          addFiles(selected, Array.from(e.dataTransfer.files));
        }
      }}
    >
      <GalleryStyles />
      {waitingPack && (
        <div role="status" className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-[14px] border border-amber-300 bg-amber-100 px-4 py-2.5 text-sm font-semibold text-amber-900">
          <span>We are waiting for Paystack to confirm your payment. If you have paid, it only takes a moment.</span>
          <button type="button" onClick={() => void recheckPack()} className="inline-flex h-9 items-center rounded-[10px] bg-amber-900 px-3.5 text-sm font-bold text-white hover:opacity-90">Check again</button>
        </div>
      )}
      {roomOpen && selected && <AddRoom gallery={selected} onClose={() => setRoomOpen(false)} />}

      {/* Top bar, the same as the rest of the builder */}
      <div className="grid shrink-0 grid-cols-[1fr_auto] items-center gap-3 rounded-[18px] border border-line bg-card px-3 py-2.5 shadow-card lg:grid-cols-[1fr_auto_1fr]">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/studio" aria-label="Back to Studio" title="Back to Studio" className={cn(iconButton, "shrink-0")}>
            <Ico name="back" />
          </Link>
          <div className="min-w-0">
            <h1 className="m-0 truncate text-[16px] font-extrabold tracking-[-0.01em]">Client galleries</h1>
            <p className="m-0 truncate text-[12px] text-muted">{site?.name ? `${site.name}.rezlify.com` : (site?.title ?? "Your projects")}</p>
          </div>
        </div>

        <p className="m-0 hidden text-[13px] tabular-nums text-muted lg:block">
          {galleries.length} {galleries.length === 1 ? "project" : "projects"} · {pictures(total)}
        </p>

        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch the builder to light mode" : "Switch the builder to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"} className={iconButton}>
            <Ico name={theme === "dark" ? "sun" : "moon"} />
          </button>
          <details className="relative">
            <summary aria-label="Manage" title="Manage" className={cn(iconButton, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
              <Ico name="manage" />
            </summary>
            <ul className="absolute right-0 z-30 m-0 mt-1.5 w-52 list-none rounded-[14px] border border-line bg-card p-1.5 shadow-lift">
              {MANAGE.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} aria-current={label === "Galleries" ? "page" : undefined} className={cn("flex items-center rounded-[8px] px-3 py-2 text-sm font-semibold hover:bg-sand", label === "Galleries" && "bg-brand-50 text-brand-500")}>{label}</Link>
                </li>
              ))}
            </ul>
          </details>
          <button type="button" onClick={() => { setCreating(true); setView("projects"); }} className={gradientButton}>
            <Ico name="plus" />
            <span className="hidden sm:inline">New project</span>
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" className="fixed bottom-5 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-center text-sm font-medium text-white shadow-lift">
          {notice}
        </p>
      )}

      {/* One column at a time on small screens */}
      <div className="flex shrink-0 gap-1 rounded-[12px] bg-card p-1 lg:hidden" role="tablist" aria-label="Galleries view">
        {([["projects", "Projects"], ["pictures", "Pictures"], ["settings", "Settings"]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => setView(key)} className={cn("h-9 flex-1 rounded-[9px] text-sm font-semibold", view === key ? "bg-sand shadow-sm" : "text-muted")}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] gap-3 lg:grid-cols-[300px_minmax(0,1fr)_360px]">
        {/* Projects */}
        <div className={cn("min-h-0 space-y-3 overflow-y-auto lg:block", view !== "projects" && "hidden")}>
          {creating && (
            <Panel className="gl-slide">
              <form onSubmit={create} className="p-4">
                <h2 className="m-0 text-[15px] font-extrabold">New project</h2>
                <p className="m-0 mt-0.5 text-[12px] text-muted">One for each shoot. You can change everything later.</p>
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Tolu's 30th birthday" aria-label="Project name" autoFocus className={cn(fieldClass, "mt-3")} />
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Event date (optional)" className={cn(fieldClass, "mt-2")} />
                <div className="mt-3 flex gap-2">
                  <button type="submit" disabled={busy || !title.trim()} className={cn(gradientButton, "flex-1")}>Start project</button>
                  {galleries.length > 0 && <button type="button" onClick={() => setCreating(false)} className="inline-flex h-10 items-center rounded-[12px] border border-line-strong px-3 text-sm font-semibold hover:bg-sand">Cancel</button>}
                </div>
              </form>
            </Panel>
          )}

          {galleries.length > 0 && (
            <Panel>
              <h2 className="m-0 border-b border-line px-4 py-3 text-[13px] font-bold uppercase tracking-[0.08em] text-muted">Projects</h2>
              <ul className="m-0 list-none space-y-1 p-2">
                {galleries.map((g) => (
                  <li key={g.id}>
                    <button type="button" onClick={() => choose(g.id)} aria-current={g.id === selectedId} className={cn("flex w-full items-center gap-3 rounded-[12px] p-2 text-left transition-colors", g.id === selectedId ? "bg-brand-50 ring-1 ring-brand-500/40" : "hover:bg-sand")}>
                      <span className="size-12 shrink-0 overflow-hidden rounded-[10px] bg-sand">
                        {g.cover && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={g.cover} alt="" loading="lazy" className="size-full object-cover" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-bold">{g.title}</span>
                        <span className="block truncate text-[12px] text-muted">{g.photoCount} of {g.photoLimit}{g.eventDate ? ` · ${day(g.eventDate)}` : ""}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 text-muted">
                        {g.pin && <Ico name="lock" className="size-3.5" />}
                        <span className={cn("size-2 rounded-full", g.isExpired ? "bg-amber-500" : g.isActive ? "bg-brand-500" : "bg-line-strong")} title={g.isExpired ? "Expired" : g.isActive ? "Link on" : "Link off"} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        {/* Pictures */}
        <div className={cn("min-h-0 lg:block", view !== "pictures" && "hidden")}>
          <Panel className="relative flex h-full min-h-0 flex-col">
            {selected ? (
              <>
                <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line px-4 py-3">
                  <CapacityRing count={selected.photoCount} limit={selected.photoLimit} />
                  <div className="min-w-0 flex-1 basis-48">
                    <input
                      key={`t${selected.id}`}
                      defaultValue={selected.title}
                      maxLength={120}
                      aria-label="Project name"
                      onBlur={(e) => {
                        const value = e.target.value.trim();
                        if (!value) e.target.value = selected.title;
                        else if (value !== selected.title) void update(selected, { title: value }, "Saved.");
                      }}
                      className="h-8 w-full truncate rounded-[8px] border border-transparent bg-transparent px-1.5 text-[17px] font-extrabold hover:border-line-strong focus:border-ink/40 focus:outline-none"
                    />
                    <p className="m-0 px-1.5 text-[12px] text-muted">
                      {selected.photoCount} of {selected.photoLimit} pictures{room === 0 ? " · full" : ""}
                      {" · "}
                      <button type="button" onClick={() => setRoomOpen(true)} className={cn("font-semibold underline-offset-2 hover:underline", room === 0 ? "text-amber-700 [.builder-dark_&]:text-amber-400" : "text-brand-600 [.builder-dark_&]:text-brand-400")}>Add room</button>
                    </p>
                  </div>
                  {picked.length > 0 && (
                    <button type="button" aria-pressed={filtering} onClick={() => setOnlyFavourites((on) => !on)} className={cn("inline-flex h-10 items-center gap-2 rounded-[10px] border px-3.5 text-sm font-semibold", filtering ? "border-red-500 bg-red-500 text-white" : "border-line-strong bg-card hover:border-ink/40")}>
                      <Ico name="heart" className="size-4" />
                      {picked.length} {picked.length === 1 ? "favourite" : "favourites"}
                    </button>
                  )}
                  <input ref={picker} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; addFiles(selected, files); }} className="sr-only" tabIndex={-1} aria-hidden="true" />
                  <button type="button" disabled={room === 0} onClick={() => picker.current?.click()} className={gradientButton}>
                    <Ico name="upload" />
                    Add pictures
                  </button>
                </div>

                {strip && (
                  <div className="gl-slide mx-4 mt-3 shrink-0 overflow-hidden rounded-[12px] border border-line bg-sand" aria-live="polite">
                    <div className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]">
                      <span className="font-semibold">
                        {uploads.busy ? `${uploads.batch.done} of ${uploads.batch.total} uploaded` : `${pictures(uploads.batch.done)} added${uploads.batch.failed ? ` · ${uploads.batch.failed} failed` : ""}`}
                      </span>
                      <span className="tabular-nums text-muted">{uploads.busy ? `${percent}%` : "Done"}</span>
                    </div>
                    <div className="relative h-1.5 overflow-hidden bg-line">
                      <div className="h-full rounded-r-full bg-gradient-to-r from-brand-500 to-brand-300 transition-[width] duration-300" style={{ width: `${uploads.busy ? percent : 100}%` }} />
                      {uploads.busy && <div className="gl-sheen absolute inset-0" aria-hidden="true" />}
                    </div>
                  </div>
                )}

                <div className="min-h-0 flex-1 overflow-y-auto p-4">
                  {filtering && (
                    <div className="gl-slide mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-line bg-sand px-3 py-2 text-[13px]">
                      <span className="font-semibold">Your client picked these {picked.length}.</span>
                      <button type="button" onClick={() => void copy(picked.map((p) => p.name || `Picture ${selected.photos.indexOf(p) + 1}`).join("\n"), "File names copied.")} className="font-bold text-brand-600 hover:underline">Copy file names</button>
                    </div>
                  )}
                  {selected.photos.length === 0 && mine.length === 0 ? (
                    <button
                      type="button"
                      disabled={room === 0}
                      onClick={() => picker.current?.click()}
                      className="flex h-full min-h-72 w-full flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-line-strong bg-sand/50 p-6 text-center transition-colors hover:border-brand-500 hover:bg-brand-50"
                    >
                      <span className="gl-bob flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-500"><Ico name="upload" className="size-7" /></span>
                      <span className="mt-4 text-[17px] font-extrabold">Drop your pictures here</span>
                      <span className="mt-1 max-w-xs text-[13px] text-muted">or tap to choose them from your phone or computer. JPG, PNG or WebP, up to {selected.photoLimit} in this project.</span>
                    </button>
                  ) : (
                    <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-3 xl:grid-cols-4">
                      {(filtering ? picked : selected.photos).map((p) => (
                        <PhotoTile key={p.id} photo={p} index={selected.photos.indexOf(p)} busy={busy || uploads.busy} onRemove={() => void removePhoto(selected, p.id)} onSettled={(preview) => settled(selected.id, p.id, preview)} />
                      ))}
                      {!filtering && mine.map((item) => (
                        <UploadTile key={item.key} item={item} onRetry={() => uploads.retry(item.key)} onDismiss={() => uploads.dismiss(item.key)} />
                      ))}
                      {room > 0 && !filtering && (
                        <li>
                          <button type="button" onClick={() => picker.current?.click()} className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-[12px] border-2 border-dashed border-line-strong text-muted transition-colors hover:border-brand-500 hover:text-brand-500">
                            <Ico name="plus" className="size-6" />
                            <span className="text-[12px] font-semibold">Add more</span>
                          </button>
                        </li>
                      )}
                    </ul>
                  )}
                  {room === 0 && selected.photoCount >= selected.photoLimit && (
                    <p className="mt-4 text-center text-[13px] text-muted">
                      This project is full. Take some pictures out, or{" "}
                      <button type="button" onClick={() => setRoomOpen(true)} className="font-bold text-brand-600 underline-offset-2 hover:underline [.builder-dark_&]:text-brand-400">add room</button>.
                    </p>
                  )}
                </div>

                {dragging && (
                  <div className="pointer-events-none absolute inset-2 z-20 flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-brand-500 bg-card/85 backdrop-blur-sm" aria-hidden="true">
                    <span className="gl-bob flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-400 text-white shadow-lift"><Ico name="upload" className="size-8" /></span>
                    <p className="mt-4 text-[18px] font-extrabold">Drop to add to {selected.title}</p>
                    <p className="text-[13px] text-muted">{room > 0 ? `Room for ${room} more` : "This project is full"}</p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex h-full min-h-72 flex-col items-center justify-center p-8 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-500"><Ico name="hero" className="size-7" /></span>
                <p className="mt-4 text-[17px] font-extrabold">Start your first project</p>
                <p className="mt-1 max-w-xs text-[13px] text-muted">A project is one shoot: a birthday, a wedding, a portrait day. Add the pictures and send your client the private link.</p>
              </div>
            )}
          </Panel>
        </div>

        {/* Settings */}
        <div className={cn("min-h-0 overflow-y-auto lg:block", view !== "settings" && "hidden")}>
          {selected ? (
            <ProjectSettings key={selected.id} gallery={selected} busy={busy} onUpdate={(input, done) => void update(selected, input, done)} onCopy={(url) => void copy(url)} onDelete={() => void remove(selected)} />
          ) : (
            <Panel>
              <div className="p-4 text-[13px] text-muted">Pick a project to choose who can see it, set a PIN or an end date, and decide what people can download.</div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
