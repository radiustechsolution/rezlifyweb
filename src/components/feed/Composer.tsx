"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChatAvatar } from "@/components/chat/ChatAvatar";
import { TownPicker } from "@/components/ui/TownPicker";
import { createPost, FeedError, MAX_PHOTOS, type Post } from "@/lib/feed";
import { slugify, states } from "@/lib/mock/locations";
import { useSession, useSessionStatus } from "@/lib/session";
import { tradeGroups } from "@/lib/trades";
import { cn } from "@/lib/utils";

type Photo = { id: string; file: File; url: string };

const MAX_MB = 10;

const select =
  "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-sm focus:border-ink/40 focus:outline-none";

/**
 * Write a post. Anyone signed in: as themselves (a request, a question) or, with an approved
 * business page, as the business. Optional trade tag and town (their own by default).
 */
export function Composer({ onPosted }: { onPosted: (post: Post) => void }) {
  const router = useRouter();
  const status = useSessionStatus();
  const me = useSession();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [trade, setTrade] = useState("");
  const [asBusiness, setAsBusiness] = useState(false);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [state, setState] = useState("");
  const [town, setTown] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);

  const business = me?.business?.status === "active" && !me.business.adsHidden ? me.business : null;
  const myPlace = [me?.city, states.find((s) => s.slug === me?.state)?.name].filter(Boolean).join(", ");

  useEffect(() => {
    if (open) text.current?.focus();
  }, [open]);

  if (status === "loading") return <div className="h-[72px] animate-pulse rounded-[20px] bg-card" />;

  if (status === "guest" || !me) {
    return (
      <div className="flex items-center gap-3 rounded-[20px] border border-line bg-card p-4 shadow-[var(--shadow-card)]">
        <p className="flex-1 text-sm text-muted">Need an artisan, or have work to show? Sign in to post.</p>
        <Link href="/login?next=%2Ffeed" className="inline-flex h-10 shrink-0 items-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white">
          Sign in
        </Link>
      </div>
    );
  }

  function addPhotos(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/") && f.size <= MAX_MB * 1024 * 1024);
    const added = files.slice(0, MAX_PHOTOS - photos.length).map((file) => ({ id: `${file.name}-${Math.random().toString(36).slice(2)}`, file, url: URL.createObjectURL(file) }));
    setPhotos((p) => [...p, ...added]);
    if (input.current) input.current.value = "";
    if (added.length) setOpen(true);
  }

  function removePhoto(id: string) {
    setPhotos((list) => {
      const p = list.find((x) => x.id === id);
      if (p) URL.revokeObjectURL(p.url);
      return list.filter((x) => x.id !== id);
    });
  }

  function reset() {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setBody("");
    setPhotos([]);
    setTrade("");
    setPlaceOpen(false);
    setState("");
    setTown("");
    setError("");
    setOpen(false);
  }

  async function submit() {
    if (!body.trim() && !photos.length) {
      setError("Write something or add a photo.");
      return;
    }
    if (placeOpen && !asBusiness && (!state || !town)) {
      setError("Choose the state and town, or keep your own town.");
      return;
    }
    const form = new FormData();
    if (body.trim()) form.set("body", body.trim());
    photos.forEach((p) => form.append("photos[]", p.file));
    if (trade) form.set("trade", trade);
    form.set("as", asBusiness ? "business" : "me");
    if (placeOpen && !asBusiness) {
      form.set("state", state);
      form.set("city", slugify(town));
    }

    setBusy(true);
    setError("");
    try {
      const post = await createPost(form);
      onPosted(post);
      reset();
    } catch (e) {
      if (e instanceof FeedError && e.status === 401) {
        router.push("/login?next=%2Ffeed");
        return;
      }
      if (e instanceof FeedError && e.code === "email_unverified") {
        router.push("/verify-email?next=%2Ffeed");
        return;
      }
      setError(e instanceof Error ? e.message : "We couldn't post that. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const who = asBusiness && business ? "your business" : "you";

  return (
    <div className="rounded-[20px] border border-line bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex gap-3">
        <ChatAvatar name={me.name} url={me.avatarUrl} />
        <div className="min-w-0 flex-1">
          <label htmlFor="post-body" className="sr-only">
            Write a post
          </label>
          <textarea
            id="post-body"
            ref={text}
            rows={open ? 4 : 1}
            value={body}
            maxLength={1000}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setBody(e.target.value);
              if (error) setError("");
            }}
            placeholder={business ? "Show your work, or ask for help…" : "Looking for an artisan? Ask here…"}
            className={cn(
              "w-full resize-none rounded-2xl border border-line-strong bg-paper px-4 py-2.5 text-[15px] leading-relaxed placeholder:text-subtle focus:border-ink/40 focus:outline-none",
              !open && "h-11 overflow-hidden",
            )}
          />
        </div>
      </div>

      <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addPhotos(e.target.files)} />

      {photos.length ? (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {photos.map((p) => (
            <div key={p.id} className="relative aspect-square overflow-hidden rounded-xl border border-line bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="h-full w-full object-cover" />
              <button type="button" onClick={() => removePhoto(p.id)} aria-label="Remove photo" className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink/70 text-white">
                <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                  <path d="m4 4 8 8M12 4l-8 8" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {open ? (
        <div className="mt-4 space-y-3">
          {business ? (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted">Post as</p>
              <div className="flex gap-2">
                {[
                  { on: false, label: "Me" },
                  { on: true, label: "My business" },
                ].map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    onClick={() => setAsBusiness(o.on)}
                    className={cn(
                      "h-9 rounded-full border px-3.5 text-sm font-semibold transition-colors",
                      asBusiness === o.on ? "border-ink bg-ink text-white" : "border-line-strong bg-card text-ink-3",
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="post-trade" className="mb-1.5 block text-xs font-semibold text-muted">
                Trade <span className="font-normal">(optional)</span>
              </label>
              <select id="post-trade" value={trade} onChange={(e) => setTrade(e.target.value)} className={select}>
                <option value="">{asBusiness ? "Your own trade" : "None"}</option>
                {tradeGroups.map((g) => (
                  <optgroup key={g.slug} label={g.name}>
                    {g.trades.map((t) => (
                      <option key={t.slug} value={t.slug}>
                        {t.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted">Town</p>
              {asBusiness ? (
                <p className="flex h-10 items-center text-sm text-ink-3">Your business&apos;s town</p>
              ) : !placeOpen ? (
                <p className="flex h-10 items-center gap-2 text-sm text-ink-3">
                  <span className="truncate">{myPlace || "Not set"}</span>
                  <button type="button" onClick={() => setPlaceOpen(true)} className="shrink-0 font-semibold text-ink underline underline-offset-4">
                    Change
                  </button>
                </p>
              ) : (
                <select
                  aria-label="State"
                  value={state}
                  onChange={(e) => {
                    setState(e.target.value);
                    setTown("");
                  }}
                  className={select}
                >
                  <option value="">Choose state</option>
                  {states.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {placeOpen && !asBusiness && state ? <TownPicker state={state} value={town} onChange={setTown} name="post-town" label="Town" /> : null}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-danger-600">
          {error}
        </p>
      ) : null}

      <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={photos.length >= MAX_PHOTOS}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-sm font-semibold text-ink-3 hover:bg-sand hover:text-ink disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="m20.5 16-4.5-4.5L7 19" />
          </svg>
          Photo{photos.length ? ` (${photos.length}/${MAX_PHOTOS})` : ""}
        </button>
        <span className="flex-1" />
        {open ? (
          <button type="button" onClick={reset} className="h-9 px-3 text-sm font-semibold text-muted hover:text-ink">
            Cancel
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => (open ? void submit() : setOpen(true))}
          disabled={busy}
          className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-60"
        >
          {busy ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
          {busy ? "Posting…" : "Post"}
        </button>
      </div>
      {open ? <p className="mt-2 text-xs text-muted">Posted by {who}. Everyone on Rezlify can see it. Never ask for or send payment outside Rezlify.</p> : null}
    </div>
  );
}
