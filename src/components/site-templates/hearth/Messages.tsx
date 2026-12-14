"use client";

import { useEffect, useState } from "react";
import { safeUrl, youtubeId, youtubeThumb } from "../anchor/helpers";
import { PlayVideo } from "../shared/PlayVideo";
import { PlayInBar } from "../shared/SitePlayer";
import { Words } from "./Words";

export type Message = { title?: string; speaker?: string; date?: string; length?: string; videoUrl?: string; audioUrl?: string; photo?: string; text?: string };

const kindOf = (m: Message) => {
  const v = Boolean(safeUrl(m.videoUrl));
  const a = Boolean(safeUrl(m.audioUrl));
  return v && a ? "Video + audio" : a ? "Audio" : "Video";
};

/** One short, stable name for each message, taken from its title, so a shared link can point at it. */
const slugsOf = (list: Message[]): string[] => {
  const seen = new Map<string, number>();
  return list.map((m, i) => {
    const base = (m.title ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || `message-${i + 1}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  });
};

/** How a message that someone opened from a shared link stands out for a few seconds. */
const HOT = { outline: "3px solid var(--hr-acc, currentColor)", outlineOffset: "6px", borderRadius: 18 } as const;

/** Share one message: the phone's own share sheet when there is one, otherwise the link is copied. The link opens this page at that message. */
function ShareButton({ slug, title }: { slug: string; title: string }) {
  const [note, setNote] = useState("");
  async function share() {
    const u = new URL(window.location.href);
    u.searchParams.set("message", slug);
    u.hash = `msg-${slug}`;
    const link = u.toString();
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setNote("Link copied");
    } catch (e) {
      // Closing the share sheet is not a problem.
      if (e instanceof DOMException && e.name === "AbortError") return;
      setNote("Could not copy. Copy the address from your browser.");
    }
    window.setTimeout(() => setNote(""), 2500);
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" className="hr-btn cursor-pointer bg-transparent" style={{ color: "inherit", font: "inherit", fontWeight: 700 }} onClick={() => void share()} aria-label={`Share ${title}`}>Share</button>
      {note && <span role="status" className="text-[13px]" style={{ color: "var(--an-mu)" }}>{note}</span>}
    </span>
  );
}

const frame = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;

const Triangle = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
);

/** The picture of a message: the owner's photo, or the one YouTube made for the video. */
function Cover({ m }: { m: Message }) {
  const src = safeUrl(m.photo) ?? youtubeThumb(m.videoUrl, "hq");
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" loading="lazy" className="hr-img" /> : null;
}

/** The audio bar: it plays right here on the page. */
function AudioBar({ url, label, onClose }: { url: string; label: string; onClose?: () => void }) {
  return <PlayInBar url={url} label={label} onClose={onClose} />;
}

/** One message: a picture with its kind and length, its title and who spoke. The play button opens the video on the page. */
function Card({ m, sound, setSound, i, slug, hot }: { m: Message; sound: number | null; setSound: (n: number | null) => void; i: number; slug: string; hot: boolean }) {
  const audio = safeUrl(m.audioUrl);
  const video = safeUrl(m.videoUrl);
  return (
    <div className="an-rv" id={`msg-${slug}`} style={hot ? HOT : undefined}>
      <div className="hr-pic hr-onp h-[210px] rounded-[18px]">
        <Cover m={m} />
        <span className="hr-badge left-3 top-3">{kindOf(m)}</span>
        {m.length && <span className="hr-badge bottom-3 right-3">{m.length}</span>}
        {video ? (
          <PlayVideo url={video} title={`Play ${m.title ?? "message"}`} className="hr-play size-[52px]"><Triangle size={20} /></PlayVideo>
        ) : audio ? (
          <button type="button" className="hr-play size-[52px]" aria-label={`Listen to ${m.title ?? "message"}`} onClick={() => setSound(sound === i ? null : i)}><Triangle size={20} /></button>
        ) : (
          <span className="hr-play size-[52px]" aria-hidden="true"><Triangle size={20} /></span>
        )}
      </div>
      <div className="mt-3.5 text-[19px] font-bold leading-tight"><Words c={m} k="title" /></div>
      <div className="mt-1 text-[13px]" style={{ color: "var(--an-mu)" }}>{[m.speaker, m.date].filter(Boolean).join(" · ")}</div>
      <div className="mt-2"><ShareButton slug={slug} title={m.title ?? "message"} /></div>
      {audio && sound === i && <div className="mt-3"><AudioBar url={audio} label={m.title ?? "message"} onClose={() => setSound(null)} /></div>}
    </div>
  );
}

/** Opens a message's video: a YouTube link plays on the page by the caller, any other link in a new tab. */
const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

/** One message as a row: a small picture, the title, who spoke and when, and Watch and Listen. */
function Row({ m, sound, setSound, i, slug, hot }: { m: Message; sound: number | null; setSound: (n: number | null) => void; i: number; slug: string; hot: boolean }) {
  const audio = safeUrl(m.audioUrl);
  const video = safeUrl(m.videoUrl);
  const [watching, setWatching] = useState(false);
  const id = youtubeId(video);
  return (
    <li className="hr-card p-3 sm:p-4" id={`msg-${slug}`} style={hot ? HOT : undefined}>
      <div className="flex flex-wrap items-center gap-4">
        <div className="hr-pic hr-onp h-[88px] w-[140px] flex-none rounded-[12px] sm:h-[96px] sm:w-[170px]">
          <Cover m={m} />
          {m.length && <span className="hr-badge bottom-1.5 right-1.5">{m.length}</span>}
          {watching && id && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setWatching(false)}>
              <div className="relative aspect-video w-full max-w-[900px]" onClick={(e) => e.stopPropagation()}>
                <iframe src={frame(id)} title={m.title ?? "Message"} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="size-full rounded-[14px] border-0" />
                <button type="button" onClick={() => setWatching(false)} aria-label="Close video" className="absolute -top-11 right-0 cursor-pointer rounded-full border-0 bg-white/15 px-3 py-1.5 text-sm font-bold text-white">Close</button>
              </div>
            </div>
          )}
        </div>
        <div className="min-w-0 flex-[1_1_220px]">
          <div className="text-[18px] font-bold leading-tight"><Words c={m} k="title" /></div>
          <div className="mt-1 text-[13px]" style={{ color: "var(--an-mu)" }}>{[m.speaker, m.date, kindOf(m)].filter(Boolean).join(" · ")}</div>
        </div>
        <div className="flex flex-none gap-2">
          {video && <button type="button" className="hr-btn hr-btn-fill cursor-pointer" style={{ font: "inherit", fontWeight: 700 }} onClick={() => (id ? setWatching(true) : open(video))}>Watch</button>}
          {audio && <button type="button" className="hr-btn cursor-pointer bg-transparent" style={{ color: "inherit", font: "inherit", fontWeight: 700 }} onClick={() => setSound(sound === i ? null : i)}>Listen</button>}
          <ShareButton slug={slug} title={m.title ?? "message"} />
        </div>
      </div>
      {audio && sound === i && <div className="mt-3"><AudioBar url={audio} label={m.title ?? "message"} onClose={() => setSound(null)} /></div>}
    </li>
  );
}

/** A player with a playlist beside it: pick a message on the right and it opens on the left. */
function Player({ list, sel, setSel, slugs, hot }: { list: Message[]; sel: number; setSel: (n: number) => void; slugs: string[]; hot: string | null }) {
  const m = list[sel];
  const video = safeUrl(m.videoUrl);
  const audio = safeUrl(m.audioUrl);
  const id = youtubeId(video);
  const [playing, setPlaying] = useState<"video" | "audio" | null>(null);
  const choose = (n: number) => { setPlaying(null); setSel(n); };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="hr-card overflow-hidden" id={`msg-${slugs[sel]}`} style={hot === slugs[sel] ? HOT : undefined}>
        <div className="hr-pic hr-onp aspect-video w-full">
          <Cover m={m} />
          <span className="hr-badge left-3.5 top-3.5">{kindOf(m)}</span>
          {m.length && <span className="hr-badge bottom-3.5 right-3.5">{m.length}</span>}
          {video ? (
            <button type="button" className="hr-play size-[72px]" aria-label={`Play ${m.title ?? "message"}`} onClick={() => (id ? setPlaying("video") : open(video))}><Triangle size={28} /></button>
          ) : audio ? (
            <button type="button" className="hr-play size-[72px]" aria-label={`Listen to ${m.title ?? "message"}`} onClick={() => setPlaying("audio")}><Triangle size={28} /></button>
          ) : null}
          {playing === "video" && id && (
            <div className="absolute inset-0 z-10 bg-black"><iframe src={frame(id)} title={m.title ?? "Message"} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="size-full border-0" /></div>
          )}
        </div>
        <div className="p-6 md:p-7">
          <div className="text-sm font-bold" style={{ color: "var(--hr-acc)" }}>{m.date}</div>
          <div className="hr-h mt-1.5 text-[24px] md:text-[28px]"><Words c={m} k="title" /></div>
          <div className="mt-1 text-sm" style={{ color: "var(--an-mu)" }}><Words c={m} k="speaker" /></div>
          {m.text && <p className="mb-0 mt-3 text-base leading-[1.6]" style={{ color: "var(--an-mu)" }}><Words c={m} k="text" /></p>}
          <div className="mt-4"><ShareButton slug={slugs[sel]} title={m.title ?? "message"} /></div>
          {audio && (video ? <div className="mt-4"><button type="button" className="hr-btn cursor-pointer bg-transparent" style={{ color: "inherit", font: "inherit", fontWeight: 700 }} onClick={() => setPlaying(playing === "audio" ? null : "audio")}>Listen instead</button></div> : null)}
          {audio && playing === "audio" && <div className="mt-4"><AudioBar url={audio} label={m.title ?? "message"} onClose={() => setPlaying(null)} /></div>}
        </div>
      </div>
      <ul className="m-0 flex max-h-[560px] list-none flex-col gap-2 overflow-y-auto p-0">
        {list.map((x, n) => (
          <li key={n}>
            <button type="button" onClick={() => choose(n)} aria-current={n === sel} className="hr-card flex w-full cursor-pointer items-center gap-3 p-2.5 text-left" style={{ font: "inherit", color: "inherit", ...(n === sel ? { borderColor: "var(--hr-acc)" } : {}) }}>
              <span className="hr-pic hr-onp block h-[60px] w-[96px] flex-none rounded-[10px]"><Cover m={x} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold leading-tight"><Words c={x} k="title" /></span>
                <span className="mt-0.5 block text-[12.5px]" style={{ color: "var(--an-mu)" }}>{[x.speaker, kindOf(x), x.length].filter(Boolean).join(" · ")}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The messages: the first one large, with Watch and Listen, and the rest as cards. Audio plays in a bar; video plays over its picture. */
export function Messages({ list, allHref, layout = "featured", filterLabels = ["All", "Video", "Audio"] }: { list: Message[]; allHref: string; layout?: string; filterLabels?: string[] }) {
  const [filter, setFilter] = useState(0);
  const [sound, setSound] = useState<number | null>(null);
  const [watching, setWatching] = useState(false);
  const slugs = slugsOf(list);
  const slugOf = (m: Message) => slugs[list.indexOf(m)];
  /** The message someone was sent to by a shared link: it comes first in the big layout, and it is outlined for a few seconds. */
  const [lift, setLift] = useState<string | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const shown = list.filter((m) => filter === 0 || (filter === 1 ? kindOf(m) !== "Audio" : Boolean(safeUrl(m.audioUrl))));
  const [sel, setSel] = useState(0);
  const lead = lift ? shown.find((m) => slugOf(m) === lift) : undefined;
  const ordered = lead ? [lead, ...shown.filter((m) => m !== lead)] : shown;
  const [first, ...rest] = ordered;

  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("message");
    const at = want ? slugs.indexOf(want) : -1;
    if (!want || at < 0) return;
    setFilter(0);
    setLift(want);
    setHot(want);
    setSel(at);
    const scroll = window.setTimeout(() => document.getElementById(`msg-${want}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 400);
    const calm = window.setTimeout(() => setHot(null), 6000);
    return () => { window.clearTimeout(scroll); window.clearTimeout(calm); };
    // Only once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const fv = first ? safeUrl(first.videoUrl) : null;
  const fa = first ? safeUrl(first.audioUrl) : null;
  const fid = youtubeId(fv);
  /** A YouTube link plays right here; any other link opens in a new tab. */
  const startWatching = () => { if (fid) setWatching(true); else if (fv) window.open(fv, "_blank", "noopener,noreferrer"); };

  const pick = (n: number) => { setFilter(n); setSound(null); setSel(0); setWatching(false); };

  return (
    <div>
      <div className="mb-7 flex flex-wrap gap-2" role="group" aria-label="Show messages">
        {filterLabels.map((l, i) => (
          <button key={l} type="button" aria-pressed={filter === i} onClick={() => pick(i)}
            className="cursor-pointer rounded-full border px-4 py-1.5 text-sm font-bold"
            style={filter === i ? { background: "var(--hr-acc)", color: "var(--hr-onacc)", borderColor: "var(--hr-acc)" } : { background: "transparent", color: "var(--hr-ink2)", borderColor: "var(--hr-btnline)", font: "inherit", fontWeight: 700, fontSize: 14 }}>
            {l}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="m-0 text-base" style={{ color: "var(--an-mu)" }}>No messages here yet.</p>}

      {layout === "grid" && shown.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((m, i) => <Card key={i} m={m} i={i} sound={sound} setSound={setSound} slug={slugOf(m)} hot={hot === slugOf(m)} />)}
        </div>
      )}

      {layout === "list" && shown.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {shown.map((m, i) => <Row key={i} m={m} i={i} sound={sound} setSound={setSound} slug={slugOf(m)} hot={hot === slugOf(m)} />)}
        </ul>
      )}

      {layout === "player" && shown.length > 0 && <Player list={shown} sel={Math.min(sel, shown.length - 1)} setSel={(n) => { setSel(n); setSound(null); }} slugs={shown.map(slugOf)} hot={hot} />}

      {(layout === "featured" || !["grid", "list", "player"].includes(layout)) && first && (
        <div className="hr-card flex flex-wrap overflow-hidden" id={`msg-${slugOf(first)}`} style={hot === slugOf(first) ? HOT : undefined}>
          <div className="hr-pic hr-onp min-h-[280px] flex-[1_1_440px] md:min-h-[340px]">
            <Cover m={first} />
            <span className="hr-badge left-3.5 top-3.5">{kindOf(first)}</span>
            {first.length && <span className="hr-badge bottom-3.5 right-3.5">{first.length}</span>}
            {fv ? <button type="button" className="hr-play size-[72px]" aria-label={`Play ${first.title ?? "message"}`} onClick={startWatching}><Triangle size={28} /></button> : <span className="hr-play size-[72px]" aria-hidden="true"><Triangle size={28} /></span>}
            {watching && fid && (
              <div className="absolute inset-0 z-10 bg-black">
                <iframe src={frame(fid)} title={first.title ?? "Message"} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="size-full border-0" />
                <button type="button" onClick={() => setWatching(false)} aria-label="Close video" className="absolute right-3 top-3 z-10 flex size-10 cursor-pointer items-center justify-center rounded-full border-0 bg-black/70 text-white">✕</button>
              </div>
            )}
          </div>
          <div className="flex flex-[1_1_360px] flex-col justify-center p-7 md:p-10">
            <div className="text-sm font-bold" style={{ color: "var(--hr-acc)" }}>{first.date}</div>
            <div className="hr-h mt-2 text-[28px] md:text-[32px]"><Words c={first} k="title" /></div>
            <div className="mt-1 text-sm" style={{ color: "var(--an-mu)" }}><Words c={first} k="speaker" /></div>
            {first.text && <p className="mb-0 mt-4 text-base leading-[1.6]" style={{ color: "var(--an-mu)" }}><Words c={first} k="text" /></p>}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {fv && <button type="button" className="hr-btn hr-btn-fill cursor-pointer" style={{ font: "inherit", fontWeight: 700 }} onClick={startWatching}>Watch</button>}
              {fa && <button type="button" className="hr-btn cursor-pointer bg-transparent" style={{ color: "inherit", font: "inherit", fontWeight: 700 }} onClick={() => setSound(sound === -1 ? null : -1)}>Listen</button>}
              <ShareButton slug={slugOf(first)} title={first.title ?? "message"} />
            </div>
            {fa && sound === -1 && <div className="mt-4"><AudioBar url={fa} label={first.title ?? "message"} onClose={() => setSound(null)} /></div>}
          </div>
        </div>
      )}

      {(layout === "featured" || !["grid", "list", "player"].includes(layout)) && rest.length > 0 && (
        <div className="mt-7 grid gap-6 md:grid-cols-3">
          {rest.slice(0, 3).map((m, i) => <Card key={i} m={m} i={i} sound={sound} setSound={setSound} slug={slugOf(m)} hot={hot === slugOf(m)} />)}
        </div>
      )}
      <div className="mt-8 text-center"><a href={allHref} className="hr-btn">See all messages</a></div>
    </div>
  );
}
