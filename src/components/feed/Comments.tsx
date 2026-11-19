"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChatAvatar } from "@/components/chat/ChatAvatar";
import { ShieldCheck } from "@/components/ui/Badge";
import { addComment, deleteComment, FeedError, fetchComments, type Post, type PostComment } from "@/lib/feed";
import { timeAgo } from "@/lib/format";
import { useSession, useSessionStatus } from "@/lib/session";

/**
 * The public comments under a post, oldest first, with a box to add one.
 * Private details (prices, addresses) belong in Message instead.
 */
export function Comments({ post, onCount, autoFocus }: { post: Post; onCount: (n: number) => void; autoFocus?: boolean }) {
  const router = useRouter();
  const status = useSessionStatus();
  const me = useSession();
  const [list, setList] = useState<PostComment[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const next = encodeURIComponent(`/posts/${post.id}`);

  useEffect(() => {
    let live = true;
    fetchComments(post.id)
      .then((page) => {
        if (!live) return;
        setList(page.data);
        setCursor(page.nextCursor);
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load the comments."))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [post.id]);

  useEffect(() => {
    if (autoFocus && status === "authenticated") box.current?.focus();
  }, [autoFocus, status]);

  async function loadMore() {
    if (!cursor) return;
    setMore(true);
    try {
      const page = await fetchComments(post.id, cursor);
      setList((l) => [...l, ...page.data.filter((c) => !l.some((x) => x.id === c.id))]);
      setCursor(page.nextCursor);
    } catch {
      /* the button stays; they can try again */
    } finally {
      setMore(false);
    }
  }

  async function send() {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    setError("");
    try {
      const res = await addComment(post.id, body);
      setList((l) => [...l, res.data]);
      onCount(res.count);
      setText("");
    } catch (e) {
      if (e instanceof FeedError && e.status === 401) return router.push(`/login?next=${next}`);
      if (e instanceof FeedError && e.code === "email_unverified") return router.push(`/verify-email?next=${next}`);
      setError(e instanceof Error ? e.message : "We couldn't post your comment.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(c: PostComment) {
    const before = list;
    setList((l) => l.filter((x) => x.id !== c.id));
    try {
      const res = await deleteComment(c.id);
      onCount(res.count);
    } catch {
      setList(before);
    }
  }

  return (
    <section aria-label="Comments" className="border-t border-line bg-paper px-4 py-3 sm:px-5">
      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <div className="h-12 animate-pulse rounded-2xl bg-sand" />
        </div>
      ) : list.length === 0 ? (
        <p className="py-1 text-sm text-muted">No comments yet. Be the first.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((c) => (
            <li key={c.id} className="flex gap-2.5">
              <Link href={c.author.business ? `/shops/${c.author.business.slug}` : `/u/${c.author.id}`} className="shrink-0">
                <ChatAvatar name={c.author.name} url={c.author.avatarUrl} className="h-8 w-8 text-[10px]" />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="rounded-2xl bg-card px-3 py-2 ring-1 ring-line">
                  <p className="flex flex-wrap items-center gap-x-1 text-[13px] font-bold leading-tight">
                    <Link href={c.author.business ? `/shops/${c.author.business.slug}` : `/u/${c.author.id}`} className="hover:underline">
                      {c.author.name}
                    </Link>
                    {c.author.isVerified ? <ShieldCheck className="h-3.5 w-3.5 text-brand-500" /> : null}
                    {c.byPostAuthor ? <span className="rounded bg-sand px-1 text-[10px] font-bold uppercase text-ink-3">Author</span> : null}
                    {c.author.business ? <span className="truncate text-xs font-medium text-muted">· {c.author.business.name}</span> : null}
                  </p>
                  <p className="mt-0.5 whitespace-pre-line break-words text-sm leading-relaxed text-ink">{c.body}</p>
                </div>
                <p className="mt-1 flex gap-3 px-3 text-[11px] text-muted">
                  <time dateTime={c.createdAt}>{timeAgo(c.createdAt)}</time>
                  {c.canDelete ? (
                    <button type="button" onClick={() => void remove(c)} className="font-semibold hover:text-danger-600">
                      Delete
                    </button>
                  ) : null}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {cursor ? (
        <button type="button" disabled={more} onClick={() => void loadMore()} className="mt-3 text-sm font-semibold text-muted hover:text-ink disabled:opacity-60">
          {more ? "Loading…" : "View more comments"}
        </button>
      ) : null}

      {status === "guest" ? (
        <p className="mt-3 text-sm text-muted">
          <Link href={`/login?next=${next}`} className="font-semibold text-ink underline underline-offset-4">
            Sign in
          </Link>{" "}
          to comment.
        </p>
      ) : status === "authenticated" && me ? (
        <div className="mt-3 flex items-end gap-2.5">
          <ChatAvatar name={me.name} url={me.avatarUrl} className="h-8 w-8 text-[10px]" />
          <label htmlFor={`comment-${post.id}`} className="sr-only">
            Write a comment
          </label>
          <textarea
            id={`comment-${post.id}`}
            ref={box}
            rows={1}
            value={text}
            maxLength={500}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            placeholder="Write a public comment…"
            className="min-h-10 flex-1 resize-none rounded-2xl border border-line-strong bg-card px-3.5 py-2 text-sm leading-relaxed placeholder:text-subtle focus:border-ink/40 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void send()}
            disabled={busy || !text.trim()}
            aria-label="Post comment"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-white disabled:opacity-40"
          >
            {busy ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12h13M13 6l6 6-6 6" />
              </svg>
            )}
          </button>
        </div>
      ) : null}
      {error ? <p className="mt-2 text-xs font-medium text-danger-600">{error}</p> : null}
    </section>
  );
}
