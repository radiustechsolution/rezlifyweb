"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useSessionStatus } from "@/lib/session";
import { VIDEO_KINDS, VIDEO_LENGTHS, VIDEO_STYLES, searchClips, searchPhotos, trackPhoto, writeScript, type Clip, type Photo, type StyleKey } from "@/lib/video-maker";
import { VIDEO_H, VIDEO_W, drawStill, loadClips, loadPhotos, playVideo, recordingType, totalSeconds, type MediaMap, type RenderProject } from "@/lib/video-render";
import { BookFrame, fieldClass, gradientButton, smallButton } from "../book/BookFrame";
import { ClipPicker } from "./ClipPicker";

type Scene = { id: number; text: string; by: string | null; seconds: number; search: string; clip: Clip | null; photo: Photo | null };

let nextId = 1;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "video";

/** Make a short vertical video from an idea: the AI writes the scenes, free stock clips go behind them, and it is put together here in the browser. */
export function VideoWorkspace() {
  const session = useSessionStatus();
  const [kind, setKind] = useState("tip");
  const [prompt, setPrompt] = useState("");
  const [length, setLength] = useState<number>(30);
  const [style, setStyle] = useState<StyleKey>("clean");
  const [signature, setSignature] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [scenes, setScenes] = useState<Scene[] | null>(null);
  const [end, setEnd] = useState("");
  const [selected, setSelected] = useState(0);
  const [picking, setPicking] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ t: number; total: number; recording: boolean } | null>(null);
  const [result, setResult] = useState<{ url: string; type: string } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const clips = useRef<MediaMap>(new Map());
  const told = useRef(new Set<string>());
  const abort = useRef<AbortController | null>(null);
  const current = VIDEO_KINDS.find((k) => k.key === kind) ?? VIDEO_KINDS[0];

  const project: RenderProject | null = useMemo(
    () => (scenes ? { scenes: scenes.map((s) => ({ text: s.text, by: s.by, seconds: s.seconds, mediaUrl: s.photo?.url ?? s.clip?.url ?? null, mediaKind: s.photo ? ("photo" as const) : s.clip ? ("clip" as const) : null, credit: s.photo?.photographer || null })), end, signature, style } : null),
    [scenes, end, signature, style],
  );

  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  // Show the picture of the chosen scene whenever something changes.
  useEffect(() => {
    if (!project || progress || !canvas.current) return;
    const id = window.setTimeout(() => { if (canvas.current) void drawStill(canvas.current, project, clips.current, Math.min(selected, project.scenes.length - 1)); }, 150);
    return () => window.clearTimeout(id);
  }, [project, selected, progress]);

  async function make(e: React.FormEvent) {
    e.preventDefault();
    if (prompt.trim().length < 10) { setError("Tell us a little more about the video: at least a sentence."); return; }
    setError("");
    setResult(null);
    try {
      setBusy("Writing your video…");
      const script = await writeScript({ kind, prompt: prompt.trim(), length });
      const list: Scene[] = script.scenes.map((s) => ({ id: nextId++, text: s.text, by: s.by, seconds: s.seconds, search: s.search, clip: null, photo: null }));

      setBusy("Finding pictures…");
      const used = new Set<string>();
      let photos = true;
      let stock = true;
      for (let i = 0; i < list.length; i += 3) {
        await Promise.all(
          list.slice(i, i + 3).map(async (scene, k) => {
            // Photos of people on one scene, a moving clip on the next. Whichever is missing, the other fills in.
            const photoTurn = (i + k) % 2 === 0;
            const tryPhoto = async () => {
              if (!photos) return false;
              try {
                const found = await searchPhotos(scene.search, 1);
                const pick = found.data.find((x) => !used.has(`p${x.id}`)) ?? found.data[0];
                if (pick) { used.add(`p${pick.id}`); scene.photo = pick; return true; }
              } catch (err) {
                if ((err as { status?: number }).status === 503) photos = false;
              }
              return false;
            };
            const tryClip = async () => {
              if (!stock) return false;
              try {
                const found = await searchClips(scene.search, 1);
                const pick = found.data.find((x) => !used.has(`c${x.id}`)) ?? found.data[0];
                if (pick) { used.add(`c${pick.id}`); scene.clip = pick; return true; }
              } catch (err) {
                if ((err as { status?: number }).status === 503) stock = false;
              }
              return false;
            };
            if (photoTurn) { if (!(await tryPhoto())) await tryClip(); } else if (!(await tryClip())) await tryPhoto();
          }),
        );
        setBusy(`Finding pictures… ${Math.min(i + 3, list.length)} of ${list.length}`);
      }

      setBusy("Loading pictures…");
      const [videos, images] = await Promise.all([loadClips(list.map((s) => s.clip?.url ?? null)), loadPhotos(list.map((s) => s.photo?.url ?? null))]);
      clips.current = new Map<string, HTMLVideoElement | HTMLImageElement>([...videos, ...images]);
      setTitle(script.title);
      setEnd(script.end || "");
      setSelected(0);
      setScenes(list);
      if (!photos && !stock) setError("Photos and clips are not switched on yet, so the scenes have a plain background.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The video could not be written.");
    } finally {
      setBusy("");
    }
  }

  const update = useCallback((id: number, patch: Partial<Scene>) => setScenes((l) => (l ? l.map((s) => (s.id === id ? { ...s, ...patch } : s)) : l)), []);

  async function chooseClip(sceneId: number, clip: Clip) {
    setPicking(null);
    const got = await loadClips([clip.url]);
    got.forEach((v, k) => clips.current.set(k, v));
    update(sceneId, { clip, photo: null });
  }

  async function choosePhoto(sceneId: number, photo: Photo) {
    setPicking(null);
    const got = await loadPhotos([photo.url]);
    got.forEach((v, k) => clips.current.set(k, v));
    update(sceneId, { photo, clip: null });
  }

  async function run(record: boolean) {
    if (!project || !canvas.current) return;
    setError("");
    setResult(null);
    abort.current = new AbortController();
    if (record && scenes) for (const sc of scenes) if (sc.photo && !told.current.has(sc.photo.id)) { told.current.add(sc.photo.id); void trackPhoto(sc.photo.downloadLocation); }
    setProgress({ t: 0, total: totalSeconds(project), recording: record });
    try {
      const out = await playVideo(canvas.current, project, clips.current, { record, signal: abort.current.signal, onProgress: (t, total) => setProgress({ t, total, recording: record }) });
      if (out) setResult({ url: URL.createObjectURL(out.blob), type: out.type });
    } catch (err) {
      setError(err instanceof Error ? err.message : "The video could not be made.");
    } finally {
      setProgress(null);
    }
  }

  if (session === "guest") return <BookFrame title="Videos" backHref="/studio" backLabel="Back to Studio" next="/account/website/videos">{null}</BookFrame>;
  if (session !== "authenticated") return null;

  return (
    <BookFrame title="Videos" sub="Make a short video for social media" backHref="/studio" backLabel="Back to Studio" next="/account/website/videos">
      <div className="min-h-0 flex-1 overflow-y-auto rounded-[18px] border border-line bg-card p-4 shadow-card sm:p-6">
        <div className="mx-auto max-w-5xl space-y-5">
          {error && <p role="alert" className="m-0 rounded-[12px] border border-line bg-sand px-4 py-2.5 text-sm font-semibold">{error}</p>}

          {!scenes && (
            <form onSubmit={make} className="mx-auto max-w-2xl space-y-3 rounded-[14px] border border-line p-4">
              <div>
                <label htmlFor="vm-kind" className="block text-[12px] text-muted">What kind of video?</label>
                <select id="vm-kind" value={kind} onChange={(e) => setKind(e.target.value)} className={cn(fieldClass, "mt-0.5 text-ink")}>
                  {VIDEO_KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
                </select>
                <p className="m-0 mt-1 text-[12px] text-muted">{current.note}</p>
              </div>
              <div>
                <label htmlFor="vm-prompt" className="block text-[12px] text-muted">What is it about?</label>
                <textarea id="vm-prompt" value={prompt} maxLength={1500} rows={4} onChange={(e) => setPrompt(e.target.value)} placeholder={current.example} className={cn(fieldClass, "mt-0.5 h-auto min-h-[100px] resize-y py-2 text-ink")} />
              </div>
              <div>
                <p className="m-0 text-[12px] text-muted">How long?</p>
                <div role="radiogroup" aria-label="How long?" className="mt-1 grid grid-cols-3 gap-2">
                  {VIDEO_LENGTHS.map((l) => (
                    <button key={l.key} type="button" role="radio" aria-checked={length === l.key} onClick={() => setLength(l.key)} className={cn("rounded-[12px] border p-3 text-left", length === l.key ? "border-2 border-ink" : "border-line-strong hover:border-ink/40")}>
                      <span className="block text-[14px] font-extrabold">{l.label}</span>
                      <span className="mt-0.5 block text-[12px] text-muted">{l.note}</span>
                    </button>
                  ))}
                </div>
              </div>
              <StyleChoice value={style} onChange={setStyle} />
              <label className="block text-[12px] text-muted">Your name or business, shown at the end (optional)
                <input className={cn(fieldClass, "mt-0.5 text-ink")} value={signature} maxLength={60} onChange={(e) => setSignature(e.target.value)} placeholder="For example: Grace Bakery, Akure" />
              </label>
              <p className="m-0 rounded-[10px] bg-sand px-3 py-2 text-[12px] text-muted">The AI writes the words and free stock clips go behind them. You can change every word and clip before the video is made. The video has no sound.</p>
              <button type="submit" disabled={busy !== ""} className={gradientButton}>{busy || "Write my video"}</button>
            </form>
          )}

          {scenes && project && (
            <div className="grid gap-6 md:grid-cols-[300px_1fr]">
              <div className="space-y-3">
                <canvas ref={canvas} width={VIDEO_W} height={VIDEO_H} className="mx-auto block w-full max-w-[300px] rounded-[12px] border border-line-strong bg-sand" aria-label="Preview of the video" />
                {progress ? (
                  <div className="space-y-2">
                    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((progress.t / progress.total) * 100)} className="h-2 overflow-hidden rounded-full bg-sand"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${Math.max(3, (progress.t / progress.total) * 100)}%` }} /></div>
                    <p className="m-0 text-[13px] text-muted">{progress.recording ? "Making your video" : "Playing"}: {Math.round(progress.t)} of {Math.round(progress.total)} seconds. Keep this tab open and in front.</p>
                    <button type="button" onClick={() => abort.current?.abort()} className={smallButton}>Stop</button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => void run(false)} className={smallButton}>Preview</button>
                    <button type="button" onClick={() => void run(true)} className={gradientButton}>Make video</button>
                  </div>
                )}
                {result && (
                  <div className="space-y-2 rounded-[12px] border border-line p-3">
                    <p className="m-0 text-[14px] font-extrabold">Your video is ready</p>
                    <a href={result.url} download={`${slug(title)}.${result.type.includes("mp4") ? "mp4" : "webm"}`} className={`${gradientButton} no-underline`}>Download video</a>
                    {!result.type.includes("mp4") && <p className="m-0 text-[12px] text-muted">This browser saves videos as WebM. If an app will not accept it, make the video again in Chrome on a phone or in Safari, which save MP4.</p>}
                  </div>
                )}
                {!recordingType() && <p className="m-0 text-[12px] text-muted">This browser cannot save videos. Use Chrome, Edge or Safari to make one.</p>}
                <p className="m-0 text-[12px] text-muted">About {Math.round(totalSeconds(project))} seconds. Making the video takes that long.</p>
              </div>

              <div className="min-w-0 space-y-3">
                <h2 className="m-0 text-[17px] font-extrabold">{title || "Your video"}</h2>
                <StyleChoice value={style} onChange={setStyle} />
                <ol className="m-0 list-none space-y-2.5 p-0">
                  {scenes.map((s, i) => (
                    <li key={s.id} className={cn("space-y-2 rounded-[12px] border bg-card p-3", selected === i ? "border-ink" : "border-line")} onClick={() => setSelected(i)}>
                      <div className="flex gap-3">
                        <div className="w-24 shrink-0">
                          {s.photo || s.clip ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={s.photo?.thumb ?? s.clip?.thumb} alt="" className="aspect-video w-full rounded-[8px] object-cover" />
                          ) : (
                            <div className="flex aspect-video w-full items-center justify-center rounded-[8px] bg-sand text-[11px] text-muted">No clip</div>
                          )}
                          {s.photo && <p className="m-0 mt-1 truncate text-[11px] text-muted">Photo: {s.photo.photographer}</p>}
                          <button type="button" onClick={() => setPicking(picking === s.id ? null : s.id)} className={cn(smallButton, "mt-1.5 w-full")}>Change picture</button>
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <textarea aria-label={`Scene ${i + 1} words`} rows={2} maxLength={220} value={s.text} onChange={(e) => update(s.id, { text: e.target.value })} className={cn(fieldClass, "h-auto min-h-[60px] resize-y py-2 text-ink")} />
                          <div className="flex items-center justify-between gap-2 text-[12px] text-muted">
                            <label className="flex items-center gap-1.5">Seconds
                              <input type="number" min={3} max={12} value={s.seconds} onChange={(e) => update(s.id, { seconds: Math.min(12, Math.max(3, Number(e.target.value) || 3)) })} className={cn(fieldClass, "h-8 w-16 px-2 text-ink")} />
                            </label>
                            <button type="button" disabled={scenes.length <= 2} onClick={() => { setScenes((l) => (l ? l.filter((x) => x.id !== s.id) : l)); setSelected(0); }} className={smallButton}>Remove</button>
                          </div>
                        </div>
                      </div>
                      {picking === s.id && <ClipPicker start={s.search} photosFirst={!s.clip} onPickClip={(c) => void chooseClip(s.id, c)} onPickPhoto={(ph) => void choosePhoto(s.id, ph)} onClose={() => setPicking(null)} />}
                    </li>
                  ))}
                </ol>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-[12px] text-muted">Closing line
                    <input className={cn(fieldClass, "mt-0.5 text-ink")} value={end} maxLength={90} onChange={(e) => setEnd(e.target.value)} />
                  </label>
                  <label className="block text-[12px] text-muted">Your name or business
                    <input className={cn(fieldClass, "mt-0.5 text-ink")} value={signature} maxLength={60} onChange={(e) => setSignature(e.target.value)} placeholder="Shown under the closing line" />
                  </label>
                </div>
                <button type="button" onClick={() => { setScenes(null); setResult(null); setProgress(null); }} className={smallButton}>Start a new video</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </BookFrame>
  );
}

function StyleChoice({ value, onChange }: { value: StyleKey; onChange: (s: StyleKey) => void }) {
  return (
    <div>
      <p className="m-0 text-[12px] text-muted">Look</p>
      <div role="radiogroup" aria-label="Look" className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {VIDEO_STYLES.map((s) => (
          <button key={s.key} type="button" role="radio" aria-checked={value === s.key} onClick={() => onChange(s.key)} className={cn("rounded-[12px] border p-2.5 text-left", value === s.key ? "border-2 border-ink" : "border-line-strong hover:border-ink/40")}>
            <span className="block text-[13px] font-extrabold">{s.label}</span>
            <span className="mt-0.5 block text-[11.5px] text-muted">{s.note}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
