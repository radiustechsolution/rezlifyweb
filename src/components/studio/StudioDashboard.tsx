"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { MEET_HOME_HREF } from "@/lib/meet-host";
import { useSession, useSessionStatus } from "@/lib/session";
import { fetchMySites, type MySiteList, type MySiteSummary } from "@/lib/site-builder";
import { getCurrentSite, setCurrentSite } from "@/lib/site-current";
import { fetchGalleries } from "@/lib/site-galleries";
import { fetchAudios, type SiteAudio } from "@/lib/site-audio";
import { fetchBooks, type SermonBook } from "@/lib/sermon-books";
import { formatNaira } from "@/lib/format";
import { studioHref } from "@/lib/studio-host";
import { BuilderLoading } from "../website/builder/BuilderLoading";
import { StudioIcon } from "./studio-icons";
import { fetchTeam, useActingAs } from "@/lib/team";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

const accentText = "text-brand-500 [.builder-dark_&]:text-brand-400";
const panel = "rounded-[16px] border border-line bg-card";

type Tile = { label: string; icon: string; sub: string; href: string; external?: boolean };

function ToolTile({ t }: { t: Tile }) {
  const cls = "group block h-full rounded-[14px] border border-line bg-card p-4 transition-colors hover:border-brand-500/50";
  const body = (
    <>
      <div className="flex items-start justify-between">
        <span className={cn("flex size-10 items-center justify-center rounded-[11px] bg-brand-500/10", accentText)}><StudioIcon name={t.icon} className="size-5" /></span>
        <StudioIcon name="arrow" className="size-4 text-subtle transition-colors group-hover:text-ink" />
      </div>
      <p className="m-0 mt-3 text-[15px] font-extrabold">{t.label}</p>
      <p className="m-0 mt-0.5 text-[13px] text-muted">{t.sub}</p>
    </>
  );
  return t.external ? <a href={t.href} target="_blank" rel="noopener" className={cls}>{body}</a> : <Link href={t.href} className={cls}>{body}</Link>;
}

type Recent = { key: string; icon: string; name: string; sub: string; tag: string; href: string; at: number };

function minutes(seconds: number | null) {
  if (!seconds) return "";
  const m = Math.max(1, Math.round(seconds / 60));
  return `${m} minute${m === 1 ? "" : "s"}`;
}

/**
 * The Studio's home: the tools to start something, what you were last working on, and how the business is doing.
 * Flat and plain, in the brand colour. The Website tile opens the list of websites, where you pick one or make another.
 */
export function StudioDashboard() {
  const session = useSessionStatus();
  const user = useSession();
  const [list, setList] = useState<MySiteList | null>(null);
  const [projects, setProjects] = useState<number | null>(null);
  const [books, setBooks] = useState<SermonBook[] | null>(null);
  const [audios, setAudios] = useState<SiteAudio[] | null>(null);
  const [error, setError] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const [invites, setInvites] = useState<string[]>([]);
  const team = useActingAs();

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/studio")}`);
    if (session !== "authenticated") return;
    let live = true;
    const timer = window.setTimeout(() => {
      fetchMySites().then((sites) => live && setList(sites)).catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load your websites."));
      fetchGalleries().then((g) => live && setProjects(g.length)).catch(() => undefined);
      fetchBooks().then((r) => live && setBooks(r.list)).catch(() => undefined);
      fetchAudios().then((r) => live && setAudios(r.list)).catch(() => undefined);
      fetchTeam().then((t) => live && setInvites(t.invites.map((i) => i.ownerName))).catch(() => undefined);
    }, 0);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [session]);

  if (error) return <p className="p-10 text-center text-sm text-muted">{error}</p>;
  if (!list) return <BuilderLoading label="Opening your Studio…" />;

  const sites = list.sites;
  const current: MySiteSummary | null = sites.find((s) => s.id === (pick ?? getCurrentSite())) ?? sites[0] ?? null;
  const first = (user?.name ?? "").trim().split(/\s+/)[0];
  const noun = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const every: Tile[] = [
    { label: "Website", icon: "globe", sub: sites.length === 0 ? "Make your first one" : `${sites.length} of ${list.limit} used`, href: studioHref("/account/websites") },
    { label: "Audio", icon: "mic", sub: audios === null ? "Your recordings" : audios.length === 0 ? "Upload your first one" : noun(audios.length, "recording", "recordings"), href: studioHref("/account/website/audio") },
    { label: "Books", icon: "book", sub: books === null ? "Your books" : books.length === 0 ? "Write your first book" : noun(books.length, "book", "books"), href: studioHref("/account/website/books") },
    { label: "Videos", icon: "spark", sub: "Make a short video", href: studioHref("/account/website/videos") },
    { label: "Events", icon: "ticket", sub: "Registrations and forms", href: studioHref("/account/events") },
    { label: "I Will Attend", icon: "photo", sub: "Flyers your guests share", href: studioHref("/account/attending") },
    { label: "Gallery", icon: "photo", sub: projects === null ? "Client photos" : projects === 0 ? "Start your first project" : noun(projects, "project", "projects"), href: studioHref("/account/website/galleries") },
    { label: "Meet", icon: "video", sub: "Opens in a new tab", href: MEET_HOME_HREF, external: true },
  ];

  // Books, videos, flyers and meetings belong to the person, not to the team they are helping.
  const tiles = team ? every.filter((t) => ["Website", "Events", "Audio", "Gallery"].includes(t.label)) : every;

  const time = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() || 0 : 0);
  const recents: Recent[] = [];
  if (current) recents.push({ key: "site", icon: "globe", name: current.title, sub: current.publishedAt ? (current.hasUnpublishedChanges ? "Website, changes not published yet" : "Website, live") : "Website, not published yet", tag: current.publishedAt ? (current.hasUnpublishedChanges ? "Changes" : "Live") : "Draft", href: studioHref("/account/website"), at: time(current.publishedAt) });
  const book = team ? undefined : books?.slice().sort((a, b) => time(b.updatedAt) - time(a.updatedAt))[0];
  if (book) recents.push({ key: "book", icon: "book", name: book.title, sub: `Book, ${book.words.toLocaleString()} words`, tag: book.paid ? "Published" : "Draft", href: studioHref(`/account/website/books/${book.id}`), at: time(book.updatedAt) });
  const audio = audios?.slice().sort((a, b) => time(b.createdAt) - time(a.createdAt))[0];
  if (audio) recents.push({ key: "audio", icon: "mic", name: audio.title, sub: `Recording${audio.seconds ? `, ${minutes(audio.seconds)}` : ""}`, tag: audio.status === "ready" ? "Ready" : audio.status === "failed" ? "Failed" : "Working", href: studioHref("/account/website/audio"), at: time(audio.createdAt) });

  const stats = [
    { label: "Orders", icon: "bag", href: studioHref("/account/website/orders"), value: String(current?.orderCount ?? 0), hint: "On your website" },
    { label: "Enquiries", icon: "mail", href: studioHref("/account/website/enquiries"), value: String(current?.newEnquiries ?? 0), hint: current && current.newEnquiries > 0 ? "Waiting for a reply" : "No new messages", alert: Boolean(current && current.newEnquiries > 0) },
    { label: "Earnings", icon: "wallet", href: studioHref("/account/website/earnings"), value: formatNaira(current?.earned ?? 0), hint: current && current.earned > 0 ? "Paid by customers" : "Nothing paid yet" },
    { label: "Products", icon: "tag", href: studioHref("/account/website/products"), value: String(current?.productCount ?? 0), hint: "In your shop" },
  ].filter((s) => !team || s.label === "Products" || (team.role === "manager" && s.label !== "Earnings"));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
      <p className={cn("m-0 text-[13px] font-bold", accentText)}>{greeting()}</p>
      <h1 className="m-0 mt-1 text-[28px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[34px]">{first ? `${first}, what are we making today?` : "What are we making today?"}</h1>
      <p className="m-0 mt-2 max-w-xl text-[15px] text-muted">Pick a tool to start, or carry on where you left off.</p>

      {!team && invites.length > 0 && (
        <Link href={studioHref("/account/team")} className="mt-5 block rounded-[14px] border border-brand-500 px-4 py-3 text-sm font-bold">
          {invites[0]} invited you to their team. Open Team to answer.
        </Link>
      )}

      <h2 className="m-0 mt-8 text-[13px] font-bold uppercase tracking-wide text-muted">Start something</h2>
      <ul className="m-0 mt-3 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 xl:grid-cols-5">
        {tiles.map((t) => <li key={t.label}><ToolTile t={t} /></li>)}
      </ul>

      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
        <section className={cn(panel, "overflow-hidden")}>
          <h2 className="m-0 border-b border-line px-5 py-4 text-[15px] font-extrabold">Continue where you left off</h2>
          {recents.length === 0 ? (
            <div className="flex flex-col items-start gap-3 px-5 py-6">
              <p className="m-0 text-sm text-muted">Nothing here yet. Start with your website, and the things you make will show up here.</p>
              <Link href={studioHref("/account/website?new=1")} onClick={() => setCurrentSite(null)} className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-600"><StudioIcon name="plus" className="size-4" />Create a website</Link>
            </div>
          ) : (
            <ul className="m-0 list-none p-0">
              {recents.map((r) => (
                <li key={r.key} className="border-b border-line last:border-b-0">
                  <Link href={r.href} className="flex items-center gap-3 px-5 py-3.5 hover:bg-sand">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-sand text-ink"><StudioIcon name={r.icon} className="size-[18px]" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{r.name}</span><span className="block truncate text-[13px] text-muted">{r.sub}</span></span>
                    <span className="shrink-0 rounded-full bg-sand px-2.5 py-0.5 text-[12px] font-bold">{r.tag}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={cn(panel, "p-5")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-[15px] font-extrabold">Your business</h2>
            {current && sites.length > 1 ? (
              <label className="relative inline-flex items-center">
                <span className="sr-only">Website to show</span>
                <select value={current.id} onChange={(e) => { setCurrentSite(e.target.value); setPick(e.target.value); }} className="h-9 max-w-44 cursor-pointer appearance-none truncate rounded-[10px] border border-line-strong bg-card py-0 pl-3 pr-8 text-[13px] font-bold text-ink hover:border-ink/40">
                  {sites.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                </select>
                <StudioIcon name="chevron" className="pointer-events-none absolute right-2.5 size-4 text-muted" />
              </label>
            ) : current ? <span className="max-w-44 truncate text-[13px] font-bold text-muted">{current.title}</span> : null}
          </div>
          {current ? (
            <ul className="m-0 mt-3 grid list-none grid-cols-2 gap-2.5 p-0">
              {stats.map((s) => (
                <li key={s.label}>
                  <Link href={s.href} className="block rounded-[12px] bg-sand p-3 transition-colors hover:bg-line">
                    <span className="flex items-center justify-between text-[12px] font-semibold text-muted"><span className="flex items-center gap-1.5"><StudioIcon name={s.icon} className="size-[15px]" />{s.label}</span>{s.alert ? <span aria-label="New" className="size-2 rounded-full bg-amber-500" /> : null}</span>
                    <span className="mt-1 block text-[22px] font-extrabold leading-tight tracking-[-0.02em] tabular-nums">{s.value}</span>
                    <span className="block text-[12px] text-muted">{s.hint}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 mt-3 text-sm text-muted">Orders, enquiries and earnings show up here once you have a website.</p>
          )}
        </section>
      </div>

      <p className="m-0 mt-8 text-center text-[13px] text-muted">More tools will appear here as we build them.</p>
    </div>
  );
}
