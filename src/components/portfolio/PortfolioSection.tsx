"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { monthLabel, type PortfolioProject } from "@/lib/portfolio";
import { cn } from "@/lib/utils";

/**
 * "Our work" on a business page: the best projects as photo cards. Tapping one opens it full
 * screen with all its photos, the story, the month and a link to see more.
 */
export function PortfolioSection({ projects, isOwner, name }: { projects: PortfolioProject[]; isOwner: boolean; name: string }) {
  const [open, setOpen] = useState<number | null>(null);

  if (!projects.length) {
    if (!isOwner) return null;
    return (
      <section aria-labelledby="work-title" className="rounded-[20px] border border-dashed border-line-strong bg-card p-6 text-center sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-brand-700" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="m3 15 5-5 5 5M14 13l2-2 5 5" />
            <circle cx="15.5" cy="8.5" r="1.3" />
          </svg>
        </span>
        <h2 id="work-title" className="mt-4 text-lg font-extrabold">Show your best work</h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">
          Customers choose who to hire by what they&apos;ve done. Add up to 10 projects with photos, a short story and a link.
        </p>
        <Link href="/account/portfolio" className="mt-5 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-3">
          Add your first project
        </Link>
      </section>
    );
  }

  const [first, ...rest] = projects;

  return (
    <section aria-labelledby="work-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="work-title" className="text-lg font-extrabold">
            Work by {name}
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {projects.length} project{projects.length === 1 ? "" : "s"} · tap one to see it all
          </p>
        </div>
        {isOwner ? (
          <Link href="/account/portfolio" className="inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3.5 text-xs font-semibold hover:bg-sand">
            Manage portfolio
          </Link>
        ) : null}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {/* The first project leads, bigger */}
        <ProjectCard project={first} onOpen={() => setOpen(0)} lead={rest.length > 0} />
        {rest.map((p, i) => (
          <ProjectCard key={p.id} project={p} onOpen={() => setOpen(i + 1)} />
        ))}
      </div>

      {open !== null ? <ProjectViewer projects={projects} start={open} onClose={() => setOpen(null)} /> : null}
    </section>
  );
}

function ProjectCard({ project: p, onOpen, lead = false }: { project: PortfolioProject; onOpen: () => void; lead?: boolean }) {
  const cover = p.photos[0];
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group relative block overflow-hidden rounded-[18px] bg-sand text-left ring-1 ring-line transition-shadow hover:shadow-[var(--shadow-card)]",
        lead ? "aspect-[4/3] sm:col-span-2 sm:aspect-[2/1]" : "aspect-[4/3]",
      )}
    >
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover.url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      ) : null}
      <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" aria-hidden />
      {p.verified ? (
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-500" aria-hidden />
          Done on Rezlify
        </span>
      ) : null}
      {p.photos.length > 1 ? (
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="6" width="14" height="14" rx="2" />
            <path d="M7 3h12a2 2 0 0 1 2 2v12" />
          </svg>
          {p.photos.length}
        </span>
      ) : null}
      <span className="absolute inset-x-0 bottom-0 p-3.5 text-white sm:p-4">
        <span className={cn("block font-extrabold leading-tight tracking-[-0.01em]", lead ? "text-lg sm:text-xl" : "text-[15px]")}>{p.title}</span>
        <span className="mt-0.5 block truncate text-xs text-white/80">
          {[p.trade?.name, monthLabel(p.completedOn)].filter(Boolean).join(" · ")}
        </span>
      </span>
    </button>
  );
}

/** One project full screen: its photos (swipe or arrows), the story and the link. */
function ProjectViewer({ projects, start, onClose }: { projects: PortfolioProject[]; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  const [photo, setPhoto] = useState(0);
  const p = projects[index];
  const shot = p.photos[photo] ?? p.photos[0];
  const many = p.photos.length > 1;

  const go = useCallback(
    (step: number) => setPhoto((n) => (n + step + p.photos.length) % p.photos.length),
    [p.photos.length],
  );
  const goProject = (step: number) => {
    setIndex((i) => (i + step + projects.length) % projects.length);
    setPhoto(0);
  };

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    }
    document.addEventListener("keydown", key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
    };
  }, [go, onClose]);

  // Swipe between photos on phones.
  const [touchX, setTouchX] = useState<number | null>(null);

  const arrow = "absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-xl text-white backdrop-blur-sm hover:bg-white/25";

  return (
    <div role="dialog" aria-modal="true" aria-label={p.title} className="fixed inset-0 z-[60] flex flex-col bg-black/95 lg:flex-row">
      {/* Photos */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center"
        onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX === null || !many) return;
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          setTouchX(null);
        }}
      >
        {shot ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={shot.id} src={shot.url} alt={`${p.title}, photo ${photo + 1}`} className="max-h-full max-w-full object-contain" />
        ) : null}
        {many ? (
          <>
            <button type="button" aria-label="Previous photo" className={cn(arrow, "left-3")} onClick={() => go(-1)}>
              ‹
            </button>
            <button type="button" aria-label="Next photo" className={cn(arrow, "right-3")} onClick={() => go(1)}>
              ›
            </button>
          </>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>

      {/* The story */}
      <aside className="max-h-[46vh] shrink-0 overflow-y-auto rounded-t-[22px] bg-card pb-[env(safe-area-inset-bottom)] lg:max-h-none lg:w-[380px] lg:rounded-none">
        <div className="p-5">
          {many ? (
            <div className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5">
              {p.photos.map((ph, i) => (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => setPhoto(i)}
                  aria-label={`Photo ${i + 1}`}
                  aria-current={i === photo ? "true" : undefined}
                  className={cn("h-14 w-14 shrink-0 overflow-hidden rounded-lg ring-2 transition", i === photo ? "ring-ink" : "opacity-70 ring-transparent hover:opacity-100")}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex items-start gap-3">
            {p.trade ? <TradeIcon trade={p.trade.slug} group={p.trade.group} size="md" /> : null}
            <div className="min-w-0">
              <h3 className="text-lg font-extrabold leading-tight tracking-[-0.01em]">{p.title}</h3>
              <p className="mt-0.5 text-sm text-muted">{[p.trade?.name, monthLabel(p.completedOn)].filter(Boolean).join(" · ")}</p>
            </div>
          </div>

          {p.verified ? (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-brand-700">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" aria-hidden />
              Done for a customer on Rezlify
            </p>
          ) : null}

          {p.description ? <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink-3">{p.description}</p> : null}

          {p.link ? (
            <a
              href={p.link}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
              className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-line-strong px-4 py-3 text-sm font-semibold hover:bg-sand"
            >
              <span className="min-w-0 truncate">See more on {p.linkHost ?? "their site"}</span>
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
              </svg>
            </a>
          ) : null}

          {projects.length > 1 ? (
            <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-sm">
              <button type="button" onClick={() => goProject(-1)} className="font-semibold text-muted hover:text-ink">
                ‹ Previous project
              </button>
              <span className="text-xs text-subtle">
                {index + 1} of {projects.length}
              </span>
              <button type="button" onClick={() => goProject(1)} className="font-semibold text-muted hover:text-ink">
                Next project ›
              </button>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
