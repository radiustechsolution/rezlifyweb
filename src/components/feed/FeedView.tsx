"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Composer } from "@/components/feed/Composer";
import { PostCard } from "@/components/feed/PostCard";
import { fetchFeed, type FeedFilters, type Post } from "@/lib/feed";
import { slugify, states } from "@/lib/mock/locations";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const WHO: { id: FeedFilters["from"]; label: string }[] = [
  { id: "", label: "Everyone" },
  { id: "business", label: "Businesses" },
  { id: "people", label: "Requests" },
];

/**
 * The feed: what businesses are showing and what people are asking for. Filter by who posted
 * and where; more loads as you reach the end.
 */
export function FeedView() {
  const me = useSession();
  const [from, setFrom] = useState<FeedFilters["from"]>("");
  const [place, setPlace] = useState<"all" | "town" | "state">("all");
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  const end = useRef<HTMLDivElement>(null);

  const myState = me?.state ?? "";
  const myTown = me?.city ?? "";
  const stateName = states.find((s) => s.slug === myState)?.name ?? "";

  const filters: FeedFilters = {
    from,
    state: place !== "all" ? myState : "",
    city: place === "town" && myTown ? slugify(myTown) : "",
  };
  const key = JSON.stringify(filters);

  // First page whenever the filters change.
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError("");
    fetchFeed(JSON.parse(key) as FeedFilters)
      .then((page) => {
        if (!live) return;
        setPosts(page.data);
        setCursor(page.nextCursor);
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load the feed."))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [key, tries]);

  const loadMore = useCallback(async () => {
    if (!cursor || more) return;
    setMore(true);
    try {
      const page = await fetchFeed(JSON.parse(key) as FeedFilters, cursor);
      setPosts((list) => [...list, ...page.data.filter((p) => !list.some((x) => x.id === p.id))]);
      setCursor(page.nextCursor);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't load more.");
    } finally {
      setMore(false);
    }
  }, [cursor, more, key]);

  // Load the next page as the end of the list comes into view.
  useEffect(() => {
    const el = end.current;
    if (!el || !cursor) return;
    const observer = new IntersectionObserver((entries) => entries[0]?.isIntersecting && void loadMore(), { rootMargin: "600px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [cursor, loadMore]);

  const chip = (on: boolean) =>
    cn("h-9 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors", on ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-3 hover:text-ink");

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Composer onPosted={(post) => setPosts((list) => [post, ...list])} />

      <div className="space-y-2 sm:flex sm:items-center sm:gap-2 sm:space-y-0">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Who posted">
          {WHO.map((w) => (
            <button key={w.label} type="button" onClick={() => setFrom(w.id)} className={chip(from === w.id)}>
              {w.label}
            </button>
          ))}
        </div>
        <span className="hidden h-6 w-px shrink-0 bg-line sm:block" aria-hidden />
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Where">
        <button type="button" onClick={() => setPlace("all")} className={chip(place === "all")}>
          All Nigeria
        </button>
        {myState ? (
          <button type="button" onClick={() => setPlace("state")} className={chip(place === "state")}>
            {stateName}
          </button>
        ) : null}
        {myState && myTown ? (
          <button type="button" onClick={() => setPlace("town")} className={chip(place === "town")}>
            {myTown}
          </button>
        ) : null}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-[20px] bg-card" />
          ))}
        </div>
      ) : error && !posts.length ? (
        <div className="rounded-[20px] border border-line bg-card px-6 py-10 text-center">
          <p className="text-sm text-muted">{error}</p>
          <button type="button" onClick={() => setTries((n) => n + 1)} className="mt-3 text-sm font-semibold underline underline-offset-4">
            Try again
          </button>
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
          <p className="font-bold">Nothing here yet</p>
          <p className="mt-1 text-sm text-muted">
            {place === "all" ? "Be the first to post." : "No posts near you yet. Try All Nigeria, or be the first to post."}
          </p>
        </div>
      ) : (
        <>
          {posts.map((p) => (
            <PostCard key={p.id} post={p} onDeleted={(id) => setPosts((list) => list.filter((x) => x.id !== id))} />
          ))}
          <div ref={end} />
          {more ? <div className="h-24 animate-pulse rounded-[20px] bg-card" /> : null}
          {!cursor ? <p className="py-4 text-center text-xs text-subtle">You&apos;re all caught up.</p> : null}
        </>
      )}
    </div>
  );
}
