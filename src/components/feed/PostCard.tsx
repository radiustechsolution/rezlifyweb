"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChatAvatar } from "@/components/chat/ChatAvatar";
import { ShieldCheck } from "@/components/ui/Badge";
import { ChatError, startPostChat } from "@/lib/chat";
import { Comments } from "@/components/feed/Comments";
import { deletePost, setLiked, type Post } from "@/lib/feed";
import { useSessionStatus } from "@/lib/session";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const LONG = 280;

/**
 * One post: who posted it (a business page or a person), when and where, the text, photos,
 * and what to do next: see the business, or find artisans for a request tagged with a trade.
 */
export function PostCard({ post, onDeleted, commentsOpen = false }: { post: Post; onDeleted?: (id: string) => void; commentsOpen?: boolean }) {
  const router = useRouter();
  const session = useSessionStatus();
  const [expanded, setExpanded] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [replying, setReplying] = useState(false);
  const [liked, setLikedState] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.likesCount);
  const [comments, setComments] = useState(post.commentsCount);
  const [showComments, setShowComments] = useState(commentsOpen);
  const [focusComment, setFocusComment] = useState(false);

  const a = post.author;
  const authorHref = a.type === "business" ? `/shops/${a.slug}` : `/u/${a.id}`;
  const body = post.body ?? "";
  const long = body.length > LONG;

  async function toggleLike() {
    if (session === "guest") {
      router.push(`/login?next=${encodeURIComponent(`/posts/${post.id}`)}`);
      return;
    }
    const want = !liked;
    setLikedState(want);
    setLikes((n) => Math.max(0, n + (want ? 1 : -1)));
    try {
      const res = await setLiked(post.id, want);
      setLikedState(res.liked);
      setLikes(res.likesCount);
    } catch {
      setLikedState(!want);
      setLikes((n) => Math.max(0, n + (want ? -1 : 1)));
    }
  }

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await deletePost(post.id);
      onDeleted?.(post.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't delete it. Please try again.");
      setBusy(false);
    }
  }

  return (
    <article className="overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]">
      <header className="flex items-start gap-3 px-4 pt-4 sm:px-5">
        <Link href={authorHref} className="shrink-0">
          <ChatAvatar name={a.name} url={a.avatarUrl} className={a.type === "business" ? "[&>span]:rounded-xl" : undefined} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-[15px] font-bold leading-tight">
            <Link href={authorHref} className="truncate hover:underline">
              {a.name}
            </Link>
            {a.isVerified ? <ShieldCheck className="h-4 w-4 shrink-0 text-brand-500" /> : null}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {a.type === "business" ? (a.kind === "artisan" ? "Artisan" : a.kind === "professional" ? "Professional" : "Business") : "Member"}
            {post.place ? ` · ${post.place}` : ""} · <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
          </p>
        </div>
        {post.mine ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            aria-label="Delete post"
            className="-mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
            </svg>
          </button>
        ) : null}
      </header>

      {post.hidden ? (
        <p className="mx-4 mt-3 rounded-xl bg-danger-50 px-3 py-2 text-xs font-medium text-danger-600 sm:mx-5">Our team took this post down. Only you can see it.</p>
      ) : null}

      {body ? (
        <div className="px-4 pt-3 sm:px-5">
          <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-ink">{long && !expanded ? `${body.slice(0, LONG).trimEnd()}…` : body}</p>
          {long ? (
            <button type="button" onClick={() => setExpanded((v) => !v)} className="mt-1 text-sm font-semibold text-muted hover:text-ink">
              {expanded ? "Show less" : "See more"}
            </button>
          ) : null}
        </div>
      ) : null}

      {post.photos.length ? <Photos post={post} onOpen={setViewing} /> : null}

      {/* Likes and comments */}
      <div className="flex items-center gap-1 px-2.5 pt-2 sm:px-3.5">
        <button
          type="button"
          onClick={() => void toggleLike()}
          aria-pressed={liked}
          aria-label={liked ? "Unlike" : "Like"}
          className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold transition-colors hover:bg-sand", liked ? "text-danger-600" : "text-ink-3")}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden>
            <path d="M12 20s-7.5-4.4-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.6 12 20 12 20Z" />
          </svg>
          {likes > 0 ? likes : ""}
        </button>
        <button
          type="button"
          onClick={() => {
            setFocusComment(!showComments);
            setShowComments(!showComments);
          }}
          aria-expanded={showComments}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold text-ink-3 transition-colors hover:bg-sand"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden>
            <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4A8 8 0 1 1 20 12Z" />
          </svg>
          {comments > 0 ? `${comments} ${comments === 1 ? "comment" : "comments"}` : "Comment"}
        </button>
      </div>

      {post.trade || a.type === "business" || !post.mine ? (
        <footer className="space-y-3 px-4 pb-4 pt-3 sm:px-5">
          {post.trade ? (
            <Link href={`/artisans/${post.trade.slug}`} className="inline-flex h-7 items-center rounded-full bg-sand px-3 text-xs font-semibold text-ink-3 hover:text-ink">
              {post.trade.name}
            </Link>
          ) : null}
          {!post.mine || a.type === "business" || post.trade ? (
            <div className="flex gap-2">
              {!post.mine ? (
                <button
                  type="button"
                  onClick={() => setReplying((v) => !v)}
                  aria-expanded={replying}
                  className={cn(
                    "inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] border px-3 text-sm font-semibold transition-colors",
                    replying ? "border-ink bg-sand" : "border-line-strong hover:bg-sand",
                  )}
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden>
                    <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5v-8Z" />
                  </svg>
                  Message
                </button>
              ) : null}
              {a.type === "business" ? (
                <Link
                  href={a.kind !== "shop" ? `/shops/${a.slug}/book` : `/shops/${a.slug}`}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-[10px] bg-ink px-3 text-sm font-semibold text-white hover:bg-ink-3"
                >
                  {a.kind !== "shop" ? "Book" : "See shop"}
                </Link>
              ) : post.trade ? (
                <Link
                  href={`/artisans/${post.trade.slug}`}
                  className="inline-flex h-10 flex-1 items-center justify-center truncate rounded-[10px] border border-line-strong px-3 text-sm font-semibold hover:bg-sand"
                >
                  Find {post.trade.name.toLowerCase().split(" / ")[0]}s
                </Link>
              ) : null}
            </div>
          ) : null}
        </footer>
      ) : (
        <div className="h-4" />
      )}

      {replying ? <Reply post={post} onClose={() => setReplying(false)} /> : null}

      {showComments ? <Comments post={post} onCount={setComments} autoFocus={focusComment} /> : null}

      {confirming ? (
        <div className="border-t border-line bg-paper px-4 py-3 sm:px-5">
          <p className="text-sm font-semibold">Delete this post?</p>
          <p className="mt-0.5 text-xs text-muted">It goes for good, with its photos.</p>
          {error ? <p className="mt-2 text-xs font-medium text-danger-600">{error}</p> : null}
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={busy} onClick={() => void remove()} className="inline-flex h-9 items-center rounded-[10px] bg-danger-600 px-4 text-sm font-semibold text-white disabled:opacity-60">
              {busy ? "Deleting…" : "Delete"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="inline-flex h-9 items-center rounded-[10px] border border-line-strong px-4 text-sm font-semibold">
              Keep it
            </button>
          </div>
        </div>
      ) : null}

      {viewing !== null ? <Viewer photos={post.photos} start={viewing} onClose={() => setViewing(null)} /> : null}
    </article>
  );
}

/** Ready-made openers: a request gets offers to help, a business post gets questions. */
function openers(post: Post): string[] {
  if (post.author.type === "business") return ["Is this available?", "How much is this?", "Where are you located?"];
  return post.trade ? ["I can do this job.", "When can I come and see it?", "What's your budget?"] : ["I can help with this.", "Is this still needed?"];
}

/** A private message to whoever posted, then straight into the chat. */
function Reply({ post, onClose }: { post: Post; onClose: () => void }) {
  const router = useRouter();
  const session = useSessionStatus();
  const quick = openers(post);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const next = encodeURIComponent(`/posts/${post.id}`);
  const who = post.author.type === "business" ? post.author.name : post.author.name.split(" ")[0];

  useEffect(() => {
    if (session === "authenticated") box.current?.focus();
  }, [session]);

  if (session === "guest") {
    return (
      <div className="flex items-center gap-3 border-t border-line bg-paper px-4 py-3 sm:px-5">
        <p className="flex-1 text-sm text-muted">Sign in to message {who}.</p>
        <Link href={`/login?next=${next}`} className="inline-flex h-9 items-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white">
          Sign in
        </Link>
      </div>
    );
  }

  async function send() {
    const body = text.trim();
    if (!body) {
      setError("Write a message first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const chat = await startPostChat(post.id, body);
      router.push(`/messages/${chat.id}`);
    } catch (e) {
      if (e instanceof ChatError && e.status === 401) {
        router.push(`/login?next=${next}`);
        return;
      }
      if (e instanceof ChatError && e.code === "email_unverified") {
        router.push(`/verify-email?next=${next}`);
        return;
      }
      setError(e instanceof Error ? e.message : "We couldn't send that. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="border-t border-line bg-paper px-4 py-3 sm:px-5">
      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
        {quick.map((q) => (
          <button key={q} type="button" onClick={() => setText(q)} className="h-8 shrink-0 rounded-full border border-line bg-card px-3 text-xs font-medium text-ink-3 hover:border-ink/25 hover:text-ink">
            {q}
          </button>
        ))}
      </div>
      <label htmlFor={`reply-${post.id}`} className="sr-only">
        Message {post.author.name}
      </label>
      <textarea
        id={`reply-${post.id}`}
        ref={box}
        rows={2}
        value={text}
        maxLength={2000}
        onChange={(e) => {
          setText(e.target.value);
          if (error) setError("");
        }}
        placeholder={`Message ${who} privately…`}
        className="mt-2 w-full resize-none rounded-2xl border border-line-strong bg-card px-4 py-2.5 text-[15px] leading-relaxed placeholder:text-subtle focus:border-ink/40 focus:outline-none"
      />
      {error ? <p className="mt-1 text-xs font-medium text-danger-600">{error}</p> : null}
      <div className="mt-2 flex items-center gap-2">
        <p className="flex-1 text-[11px] leading-snug text-muted">Only {who} sees this. Keep payments on Rezlify.</p>
        <button type="button" onClick={onClose} className="h-9 px-2 text-sm font-semibold text-muted hover:text-ink">
          Cancel
        </button>
        <button type="button" disabled={busy || session === "loading"} onClick={() => void send()} className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-60">
          {busy ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
          {busy ? "Sending…" : "Send"}
        </button>
      </div>
    </div>
  );
}

/** One photo full width; two side by side; three or more in a grid with "+N" on the last tile. */
function Photos({ post, onOpen }: { post: Post; onOpen: (i: number) => void }) {
  const photos = post.photos;
  const shown = photos.slice(0, 4);
  const extra = photos.length - shown.length;

  if (photos.length === 1) {
    const p = photos[0];
    const ratio = p.width && p.height ? Math.min(Math.max(p.width / p.height, 0.8), 1.9) : 4 / 3;
    return (
      <button type="button" onClick={() => onOpen(0)} className="mt-3 block w-full bg-sand" style={{ aspectRatio: ratio }} aria-label="View photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
      </button>
    );
  }

  return (
    <div className={cn("mt-3 grid gap-0.5", shown.length === 2 ? "grid-cols-2" : "grid-cols-2")}>
      {shown.map((p, i) => (
        <button
          key={p.url}
          type="button"
          onClick={() => onOpen(i)}
          aria-label={`View photo ${i + 1} of ${photos.length}`}
          className={cn("relative bg-sand", shown.length === 3 && i === 0 ? "row-span-2 aspect-[1/2]" : "aspect-square")}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
          {i === shown.length - 1 && extra > 0 ? (
            <span className="absolute inset-0 flex items-center justify-center bg-ink/55 text-2xl font-extrabold text-white">+{extra}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

/** Full-screen photos, with arrows and the keyboard to move between them. */
function Viewer({ photos, start, onClose }: { photos: Post["photos"]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const many = photos.length > 1;

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((n) => (n + 1) % photos.length);
      if (e.key === "ArrowLeft") setI((n) => (n - 1 + photos.length) % photos.length);
    }
    document.addEventListener("keydown", key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
    };
  }, [photos.length, onClose]);

  const arrow = "absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25";

  return (
    <div role="dialog" aria-modal="true" aria-label="Photos" className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90" onClick={onClose}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photos[i].url} alt="" className="max-h-[88vh] max-w-[94vw] object-contain" onClick={(e) => e.stopPropagation()} />
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25">
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <path d="m4 4 8 8M12 4l-8 8" />
        </svg>
      </button>
      {many ? (
        <>
          <button type="button" aria-label="Previous photo" className={cn(arrow, "left-3")} onClick={(e) => { e.stopPropagation(); setI((n) => (n - 1 + photos.length) % photos.length); }}>
            ‹
          </button>
          <button type="button" aria-label="Next photo" className={cn(arrow, "right-3")} onClick={(e) => { e.stopPropagation(); setI((n) => (n + 1) % photos.length); }}>
            ›
          </button>
          <p className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] text-sm font-semibold text-white/80">
            {i + 1} / {photos.length}
          </p>
        </>
      ) : null}
    </div>
  );
}
