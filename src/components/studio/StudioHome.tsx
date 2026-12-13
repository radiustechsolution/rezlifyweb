"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { MEET_HOME_HREF } from "@/lib/meet-host";
import { useSession, useSessionStatus } from "@/lib/session";
import { fetchMySites, type MySiteList, type MySiteSummary } from "@/lib/site-builder";
import { getCurrentSite, setCurrentSite } from "@/lib/site-current";
import { fetchGalleries } from "@/lib/site-galleries";
import { fetchAudios } from "@/lib/site-audio";
import { fetchBooks } from "@/lib/sermon-books";
import { formatNaira } from "@/lib/format";
import { studioHref } from "@/lib/studio-host";
import { BuilderLoading } from "../website/builder/BuilderLoading";
import { Ico } from "../website/builder/icons";

function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/* Small pictures that say what each feature is, drawn with plain shapes so they follow light and dark. */
function WebsiteArt() {
  return (
    <div className="absolute inset-x-5 bottom-0 top-5 overflow-hidden rounded-t-[14px] border border-b-0 border-line bg-card/80 shadow-card backdrop-blur transition-transform duration-500 group-hover:-translate-y-1.5">
      <div className="flex items-center gap-1 border-b border-line px-2.5 py-1.5">
        <span className="size-1.5 rounded-full bg-line-strong" /><span className="size-1.5 rounded-full bg-line-strong" /><span className="size-1.5 rounded-full bg-line-strong" />
        <span className="ml-2 h-2 w-24 rounded-full bg-sand" />
      </div>
      <div className="grid gap-2 p-3">
        <div className="h-9 rounded-[8px] bg-gradient-to-r from-brand-500/80 to-brand-400/60" />
        <div className="grid grid-cols-3 gap-2"><span className="h-6 rounded-[6px] bg-sand" /><span className="h-6 rounded-[6px] bg-sand" /><span className="h-6 rounded-[6px] bg-sand" /></div>
      </div>
    </div>
  );
}

function GalleryArt() {
  const tile = "rounded-[10px] border border-line shadow-card transition-transform duration-500";
  return (
    <div className="absolute inset-x-5 bottom-0 top-5 grid grid-cols-3 gap-2">
      <span className={cn(tile, "row-span-2 bg-gradient-to-b from-brand-400/70 to-brand-500/80 group-hover:-translate-y-1")} />
      <span className={cn(tile, "bg-brand-100/80 group-hover:-translate-y-2")} />
      <span className={cn(tile, "row-span-2 bg-gradient-to-b from-brand-100 to-brand-400/50 group-hover:-translate-y-1.5")} />
      <span className={cn(tile, "bg-gradient-to-br from-brand-500/60 to-brand-400/40 group-hover:-translate-y-1")} />
    </div>
  );
}

function MeetArt() {
  const tile = "rounded-[10px] border border-line shadow-card";
  return (
    <div className="absolute inset-x-5 bottom-0 top-5 grid grid-cols-2 gap-2 transition-transform duration-500 group-hover:-translate-y-1.5">
      <div className={cn(tile, "relative bg-gradient-to-br from-brand-500/80 to-brand-400/60")}><span className="absolute bottom-2 left-2 h-1.5 w-8 rounded-full bg-white/70" /></div>
      <div className={cn(tile, "relative bg-brand-100/80")}><span className="absolute bottom-2 left-2 h-1.5 w-8 rounded-full bg-brand-500/40" /></div>
      <div className={cn(tile, "relative col-span-2 bg-card/80")}>
        <span className="absolute left-1/2 top-1/2 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand-500 text-white"><Ico name="video" className="size-4" /></span>
      </div>
    </div>
  );
}

function BooksArt() {
  return (
    <div className="absolute inset-x-5 bottom-0 top-5 flex justify-center gap-2.5">
      <div className="relative w-[34%] rounded-t-[10px] border border-b-0 border-line bg-gradient-to-b from-brand-500/85 to-brand-400/65 shadow-card transition-transform duration-500 group-hover:-translate-y-2">
        <span className="absolute left-2.5 right-2.5 top-4 h-1.5 rounded-full bg-white/80" />
        <span className="absolute left-2.5 top-7 h-1.5 w-1/2 rounded-full bg-white/60" />
        <span className="absolute inset-x-2.5 bottom-3 h-px bg-white/40" />
      </div>
      <div className="grid w-[34%] content-start gap-1.5 rounded-t-[10px] border border-b-0 border-line bg-card/85 p-3 shadow-card backdrop-blur transition-transform duration-500 group-hover:-translate-y-1">
        <span className="h-1.5 w-3/5 rounded-full bg-brand-500/50" />
        <span className="h-1.5 rounded-full bg-sand" /><span className="h-1.5 rounded-full bg-sand" /><span className="h-1.5 rounded-full bg-sand" />
        <span className="h-1.5 w-4/5 rounded-full bg-sand" /><span className="h-1.5 rounded-full bg-sand" />
      </div>
    </div>
  );
}

function AudioArt() {
  const bars = [30, 55, 80, 45, 95, 65, 40, 85, 55, 30, 70, 50];
  return (
    <div className="absolute inset-x-5 bottom-0 top-5 flex flex-col justify-end gap-3 rounded-t-[12px] border border-b-0 border-line bg-card/85 p-4 shadow-card backdrop-blur">
      <div className="flex h-16 items-end gap-1.5">
        {bars.map((h, i) => (
          <span key={i} className={cn("w-full rounded-full transition-all duration-500", i < 5 ? "bg-brand-500/85" : "bg-brand-500/30", "group-hover:opacity-80")} style={{ height: `${h}%` }} />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <span className="size-3 rounded-full bg-brand-500" />
        <span className="h-1.5 flex-1 rounded-full bg-sand"><span className="block h-1.5 w-2/5 rounded-full bg-brand-500/60" /></span>
      </div>
    </div>
  );
}

type Feature = { label: string; text: string; meta: string; href: string; art: React.ReactNode; external?: boolean };

function FeatureCard({ f }: { f: Feature }) {
  const cls = "group relative flex h-full min-h-[18.5rem] flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-card transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-brand-400/60 hover:shadow-lift";
  const body = (
    <>
      <div className="relative h-36 overflow-hidden border-b border-line bg-gradient-to-b from-brand-50 to-transparent">{f.art}</div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="m-0 text-[22px] font-extrabold tracking-[-0.02em]">{f.label}</h3>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line-strong text-muted transition-colors group-hover:border-brand-500 group-hover:bg-brand-500 group-hover:text-white"><Arrow className="size-4" /></span>
        </div>
        <p className="m-0 mt-1 text-[14px] leading-snug text-muted">{f.text}</p>
        <span className="mt-auto inline-flex w-fit items-center rounded-full bg-brand-50 px-3 py-1 text-[12px] font-bold text-brand-600 [.builder-dark_&]:text-brand-400">{f.meta}</span>
      </div>
    </>
  );
  return f.external ? <a href={f.href} target="_blank" rel="noopener" className={cls}>{body}</a> : <Link href={f.href} className={cls}>{body}</Link>;
}

type Stat = { label: string; icon: string; href: string; value: string; hint: string; alert?: boolean };

function StatCard({ s, locked }: { s: Stat; locked: boolean }) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span className={cn("flex size-10 items-center justify-center rounded-[12px]", locked ? "bg-sand text-subtle" : "bg-brand-50 text-brand-500 [.builder-dark_&]:text-brand-400")}><Ico name={s.icon} className="size-5" /></span>
        {s.alert ? <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900"><span className="size-1.5 animate-pulse rounded-full bg-amber-500" />New</span> : null}
      </div>
      <p className="m-0 mt-4 text-[13px] font-semibold text-muted">{s.label}</p>
      <p className={cn("m-0 mt-0.5 text-[30px] font-extrabold leading-none tracking-[-0.03em] tabular-nums", locked && "text-subtle")}>{locked ? "–" : s.value}</p>
      <p className="m-0 mt-2 text-[12px] text-muted">{locked ? "Make a website first" : s.hint}</p>
    </>
  );
  const box = "block h-full rounded-[20px] border border-line p-4";
  if (locked) return <div className={cn(box, "bg-sand/60")} aria-disabled="true">{body}</div>;
  return <Link href={s.href} className={cn(box, "bg-card shadow-card transition-all duration-300 motion-safe:hover:-translate-y-0.5 hover:border-brand-400/60 hover:shadow-lift")}>{body}</Link>;
}

/**
 * The Studio's home. Three big things to make and share on top (website, gallery, meetings),
 * and below them what is running for the website you are working on (orders, enquiries, earnings, products).
 * The Website card opens the list of websites, where you pick one or make another.
 */
export function StudioHome() {
  const session = useSessionStatus();
  const user = useSession();
  const [list, setList] = useState<MySiteList | null>(null);
  const [projects, setProjects] = useState<number | null>(null);
  const [books, setBooks] = useState<number | null>(null);
  const [audios, setAudios] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [pick, setPick] = useState<string | null>(null);

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/studio")}`);
    if (session !== "authenticated") return;
    let live = true;
    const timer = window.setTimeout(() => {
      fetchMySites()
        .then((sites) => live && setList(sites))
        .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load your websites."));
      fetchGalleries()
        .then((galleries) => live && setProjects(galleries.length))
        .catch(() => undefined);
      fetchBooks()
        .then((r) => live && setBooks(r.list.length))
        .catch(() => undefined);
      fetchAudios()
        .then((r) => live && setAudios(r.list.length))
        .catch(() => undefined);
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

  const features: Feature[] = [
    {
      label: "Website",
      text: "Design a site for your business, add products and take orders.",
      meta: sites.length === 0 ? "Make your first one" : `${sites.length} of ${list.limit} websites`,
      href: studioHref("/account/websites"),
      art: <WebsiteArt />,
    },
    {
      label: "Audio",
      text: "Keep your sermons and songs in one place and play them on your website.",
      meta: audios === null ? "Your recordings" : audios === 0 ? "Upload your first recording" : noun(audios, "recording", "recordings"),
      href: studioHref("/account/website/audio"),
      art: <AudioArt />,
    },
    {
      label: "Books",
      text: "Turn your writing or a talk into a book with a cover, then share it with a link.",
      meta: books === null ? "Your books" : books === 0 ? "Write your first book" : noun(books, "book", "books"),
      href: studioHref("/account/website/books"),
      art: <BooksArt />,
    },
    {
      label: "Gallery",
      text: "Share photos with clients on a private link. They can pick favourites.",
      meta: projects === null ? "Private client galleries" : projects === 0 ? "Start your first project" : noun(projects, "project", "projects"),
      href: studioHref("/account/website/galleries"),
      art: <GalleryArt />,
    },
    {
      label: "Meet",
      text: "Video meetings with your clients, right from your browser.",
      meta: "Opens in a new tab",
      href: MEET_HOME_HREF,
      external: true,
      art: <MeetArt />,
    },
  ];

  const stats: Stat[] = [
    { label: "Orders", icon: "bag", href: studioHref("/account/website/orders"), value: String(current?.orderCount ?? 0), hint: "Placed on your website" },
    { label: "Enquiries", icon: "mail", href: studioHref("/account/website/enquiries"), value: String(current?.newEnquiries ?? 0), hint: current && current.newEnquiries > 0 ? "Waiting for a reply" : "No new messages", alert: Boolean(current && current.newEnquiries > 0) },
    { label: "Earnings", icon: "wallet", href: studioHref("/account/website/earnings"), value: formatNaira(current?.earned ?? 0), hint: current && current.earned > 0 ? "Paid by your customers" : "Nothing paid yet" },
    { label: "Products", icon: "tag", href: studioHref("/account/website/products"), value: String(current?.productCount ?? 0), hint: "In your shop" },
  ];

  return (
    <div className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[26rem] bg-[radial-gradient(60%_70%_at_15%_0%,color-mix(in_oklab,var(--color-brand-400)_22%,transparent),transparent),radial-gradient(45%_60%_at_90%_10%,color-mix(in_oklab,var(--color-brand-500)_14%,transparent),transparent)]" />
      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <p className="m-0 text-[13px] font-bold uppercase tracking-[0.1em] text-brand-500 [.builder-dark_&]:text-brand-400">{greeting()}</p>
        <h1 className="m-0 mt-1 text-[34px] font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-[48px]">{first ? `${first}, what are we making today?` : "What are we making today?"}</h1>
        <p className="m-0 mt-3 max-w-xl text-[15px] text-muted">Build your website, share your photos and meet your clients, all from one account.</p>

        <ul className="m-0 mt-8 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <li key={f.label}><FeatureCard f={f} /></li>
          ))}
        </ul>

        <div className="mt-12 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="m-0 text-[22px] font-extrabold tracking-[-0.02em]">Run your business</h2>
            <p className="m-0 mt-0.5 text-[13px] text-muted">{current ? "What is happening on" : "Orders, enquiries and earnings show up here once you have a website."}</p>
          </div>
          {current && (
            sites.length > 1 ? (
              <label className="relative inline-flex items-center">
                <span className="sr-only">Website to show</span>
                <select
                  value={current.id}
                  onChange={(e) => { setCurrentSite(e.target.value); setPick(e.target.value); }}
                  className="h-10 cursor-pointer appearance-none rounded-full border border-line-strong bg-card py-0 pl-4 pr-9 text-[13px] font-bold text-ink shadow-card hover:border-ink/40"
                >
                  {sites.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                </select>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-3 size-4 text-muted" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </label>
            ) : (
              <span className="inline-flex h-10 items-center rounded-full border border-line-strong bg-card px-4 text-[13px] font-bold shadow-card">{current.title}</span>
            )
          )}
        </div>

        {current ? (
          <ul className="m-0 mt-4 grid list-none grid-cols-2 gap-3 p-0 lg:grid-cols-4">
            {stats.map((s) => <li key={s.label}><StatCard s={s} locked={false} /></li>)}
          </ul>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-3 rounded-[26px] border border-dashed border-line-strong bg-card/60 px-6 py-10 text-center backdrop-blur">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-500"><Ico name="globe" className="size-6" /></span>
            <p className="m-0 text-lg font-extrabold">Start with a website</p>
            <p className="m-0 max-w-sm text-sm text-muted">Once your first website is up, its orders, enquiries, earnings and products appear here.</p>
            <Link href={studioHref("/account/website?new=1")} onClick={() => setCurrentSite(null)} className="mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-brand-500 to-brand-400 px-5 text-sm font-bold text-white shadow-card hover:opacity-90"><Ico name="plus" />Create a website</Link>
          </div>
        )}

        <div className="mt-6 flex items-center gap-3 rounded-[20px] border border-dashed border-line-strong px-4 py-3.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-sand text-subtle"><Ico name="sparkle" className="size-[18px]" /></span>
          <p className="m-0 text-[13px] text-muted"><strong className="font-bold text-ink">More is coming.</strong> New tools will appear here as we build them.</p>
        </div>
      </div>
    </div>
  );
}
