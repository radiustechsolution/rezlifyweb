"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { ProjectEditor } from "@/components/portfolio/ProjectEditor";
import { deleteProject, fetchMyPortfolio, monthLabel, PortfolioError, reorderProjects, type MyPortfolio, type PortfolioProject } from "@/lib/portfolio";
import { useSessionStatus } from "@/lib/session";
import { cn } from "@/lib/utils";

/**
 * The owner's portfolio: up to 10 projects, in the order customers see them.
 * Add, edit, move up and down, remove.
 */
export function PortfolioManager() {
  const router = useRouter();
  const session = useSessionStatus();
  const [state, setState] = useState<{ status: "loading" | "ready" | "none" | "error"; data?: MyPortfolio }>({ status: "loading" });
  const [editing, setEditing] = useState<PortfolioProject | "new" | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      setState({ status: "ready", data: await fetchMyPortfolio() });
    } catch (e) {
      if (e instanceof PortfolioError && e.status === 401) return router.replace("/login?next=%2Faccount%2Fportfolio");
      setState({ status: e instanceof PortfolioError && e.status === 404 ? "none" : "error" });
    }
  }, [router]);

  useEffect(() => {
    if (session === "guest") router.replace("/login?next=%2Faccount%2Fportfolio");
    if (session === "authenticated") void load();
  }, [session, load, router]);

  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-3xl space-y-3" aria-busy="true">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-card" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-[20px] bg-card" />
        ))}
      </div>
    );
  }

  if (state.status === "none") {
    return (
      <div className="mx-auto max-w-md rounded-[20px] border border-line bg-card p-8 text-center">
        <h1 className="text-xl font-extrabold">Set up your business page first</h1>
        <p className="mt-1.5 text-sm text-muted">Your portfolio shows on your business page, so you need one to add projects.</p>
        <Link href="/account/business" className="mt-5 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
          Open a business page
        </Link>
      </div>
    );
  }

  if (state.status === "error" || !state.data) {
    return (
      <div className="mx-auto max-w-md text-center">
        <p className="text-sm text-muted">We couldn&apos;t load your portfolio.</p>
        <button type="button" onClick={() => void load()} className="mt-3 text-sm font-semibold underline underline-offset-4">
          Try again
        </button>
      </div>
    );
  }

  const { data: projects, max, maxPhotos, shop } = state.data;
  const full = projects.length >= max;

  function setProjects(list: PortfolioProject[]) {
    setState((s) => (s.data ? { ...s, data: { ...s.data, data: list } } : s));
  }

  async function move(index: number, step: -1 | 1) {
    const to = index + step;
    if (to < 0 || to >= projects.length) return;
    const next = [...projects];
    [next[index], next[to]] = [next[to], next[index]];
    const before = projects;
    setProjects(next);
    try {
      setProjects(await reorderProjects(next.map((p) => p.id)));
    } catch {
      setProjects(before);
      setNotice("We couldn't save the new order. Please try again.");
    }
  }

  async function remove(id: number) {
    setBusy(true);
    try {
      await deleteProject(id);
      setProjects(projects.filter((p) => p.id !== id));
      setNotice("Project removed.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "We couldn't remove it.");
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/shops/${shop.slug}`} className="text-sm font-semibold text-muted hover:text-ink">
        ← {shop.name}
      </Link>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Your portfolio</h1>
          <p className="mt-1 text-sm text-muted">
            {projects.length} of {max} projects · customers see them on your page and in search
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          disabled={full}
          className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
          {full ? "Portfolio full" : "Add project"}
        </button>
      </div>

      {/* How full it is */}
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-sand" aria-hidden>
        <div className="h-full rounded-full bg-brand-500 transition-[width] duration-500" style={{ width: `${(projects.length / max) * 100}%` }} />
      </div>

      {notice ? (
        <p role="status" className="mt-4 rounded-xl bg-sand px-3.5 py-2.5 text-sm text-ink-3">
          {notice}
        </p>
      ) : null}

      {projects.length === 0 ? (
        <div className="mt-6 rounded-[22px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-brand-700" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2.5" />
              <path d="m3 15 5-5 5 5M14 13l2-2 5 5" />
              <circle cx="15.5" cy="8.5" r="1.3" />
            </svg>
          </span>
          <h2 className="mt-4 text-lg font-extrabold">Show customers what you can do</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            People hire from photos of real work. Start with your proudest job: a clear photo, a title, and a line about what you did.
          </p>
          <ul className="mx-auto mt-5 grid max-w-md gap-2 text-left text-sm text-ink-3 sm:grid-cols-2">
            {["Good light, no blur", "Before and after works well", "Say what the customer wanted", "Add your Instagram or YouTube link"].map((t) => (
              <li key={t} className="flex items-center gap-2 rounded-xl bg-paper px-3 py-2">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setEditing("new")} className="mt-6 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-3">
            Add your first project
          </button>
        </div>
      ) : (
        <>
          <p className="mt-5 text-xs text-muted">Your first project shows biggest on your page, and your first three show on your card in search. Use the arrows to change the order.</p>
          <ol className="mt-3 space-y-3">
            {projects.map((p, i) => (
              <li key={p.id} className="overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]">
                <div className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                  <button type="button" onClick={() => setEditing(p)} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-sand sm:h-28 sm:w-36" aria-label={`Edit ${p.title}`}>
                    {p.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.photos[0].url} alt="" className="h-full w-full object-cover" />
                    ) : null}
                    <span className="absolute left-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-ink px-1.5 text-[11px] font-bold text-white">{i + 1}</span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-extrabold">{p.title}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
                      {p.trade ? (
                        <span className="inline-flex items-center gap-1">
                          <TradeIcon trade={p.trade.slug} group={p.trade.group} size="sm" className="!h-5 !w-5 !rounded-md" />
                          {p.trade.name}
                        </span>
                      ) : null}
                      {p.completedOn ? <span>· {monthLabel(p.completedOn)}</span> : null}
                      <span>
                        · {p.photos.length} photo{p.photos.length === 1 ? "" : "s"}
                      </span>
                      {p.linkHost ? <span>· {p.linkHost}</span> : null}
                    </p>
                    {p.description ? <p className="mt-1.5 line-clamp-2 text-sm text-ink-3">{p.description}</p> : null}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <button type="button" onClick={() => setEditing(p)} className="inline-flex h-8 items-center rounded-lg border border-line-strong px-3 text-xs font-semibold hover:bg-sand">
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setRemoving(p.id)}
                        className="inline-flex h-8 items-center rounded-lg px-3 text-xs font-semibold text-danger-600 hover:bg-danger-50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col justify-center gap-1">
                    <OrderButton dir="up" disabled={i === 0} onClick={() => void move(i, -1)} />
                    <OrderButton dir="down" disabled={i === projects.length - 1} onClick={() => void move(i, 1)} />
                  </div>
                </div>
                {removing === p.id ? (
                  <div className="flex flex-wrap items-center gap-2 border-t border-line bg-paper px-4 py-3">
                    <p className="flex-1 text-sm">
                      Remove <span className="font-semibold">{p.title}</span> and its photos?
                    </p>
                    <button type="button" disabled={busy} onClick={() => void remove(p.id)} className="inline-flex h-9 items-center rounded-[10px] bg-danger-600 px-4 text-sm font-semibold text-white disabled:opacity-60">
                      {busy ? "Removing…" : "Remove"}
                    </button>
                    <button type="button" onClick={() => setRemoving(null)} className="inline-flex h-9 items-center rounded-[10px] border border-line-strong px-4 text-sm font-semibold">
                      Keep
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
        </>
      )}

      {editing ? (
        <ProjectEditor
          project={editing === "new" ? null : editing}
          maxPhotos={maxPhotos}
          myTrades={shop.trades}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setProjects(editing === "new" ? [...projects, saved] : projects.map((p) => (p.id === saved.id ? saved : p)));
            setNotice(editing === "new" ? "Added to your portfolio." : "Project saved.");
            setEditing(null);
          }}
        />
      ) : null}
    </div>
  );
}

function OrderButton({ dir, disabled, onClick }: { dir: "up" | "down"; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "up" ? "Move up" : "Move down"}
      className={cn("flex h-9 w-9 items-center justify-center rounded-full border border-line-strong text-ink-3 transition-colors hover:bg-sand hover:text-ink disabled:opacity-30")}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={dir === "up" ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
      </svg>
    </button>
  );
}
