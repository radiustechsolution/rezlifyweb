"use client";

import { useEffect, useRef, useState } from "react";
import { shrinkImage } from "@/lib/shrink-image";
import { SiteError } from "@/lib/site-builder";
import { GALLERY_PHOTO_TYPES, uploadGalleryPhoto, type UploadedPhoto } from "@/lib/site-galleries";

/** A picture that has been chosen but is not saved yet. `preview` is a picture of it made on the device, so it shows at once. */
export type PendingUpload = {
  key: string;
  galleryId: number;
  name: string;
  preview: string;
  state: "waiting" | "sending" | "failed";
  /** 0 to 1 */
  progress: number;
  note?: string;
};

/** Counts for the run of uploads that is going on (or just ended). */
export type Batch = { total: number; done: number; failed: number; shrunk: number };

/** How many pictures are sent at once. Three keeps a phone's connection busy without choking it. */
const AT_ONCE = 3;

type Handlers = {
  /** One picture reached the server. `preview` is the device's copy, handed over so the tile can show it until the saved one loads. */
  onUploaded: (galleryId: number, photo: UploadedPhoto, preview: string) => void;
  /** The whole run is over. */
  onFinished: (summary: Batch) => void;
};

/**
 * Sends pictures to a project, a few at a time, and keeps track of every one so the page can show it.
 * A picture the server turns away for size is sent again as a smaller copy. One that still fails stays put, with a way to try again.
 */
export function useGalleryUploads(handlers: Handlers) {
  const [items, setItems] = useState<PendingUpload[]>([]);
  const [batch, setBatch] = useState<Batch>({ total: 0, done: 0, failed: 0, shrunk: 0 });

  // The truth lives in refs, because uploads finish at any moment and need the latest list. State only mirrors it for drawing.
  const list = useRef<PendingUpload[]>([]);
  const stats = useRef<Batch>({ total: 0, done: 0, failed: 0, shrunk: 0 });
  const files = useRef(new Map<string, File>());
  const queue = useRef<string[]>([]);
  const active = useRef(0);
  const counter = useRef(0);
  const latest = useRef(handlers);

  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(
    () => () => {
      // Leaving the page: let go of the pictures made for previews.
      for (const item of list.current) URL.revokeObjectURL(item.preview);
    },
    [],
  );

  function commit(next: PendingUpload[]) {
    list.current = next;
    setItems(next);
  }

  function patch(key: string, change: Partial<PendingUpload>) {
    commit(list.current.map((i) => (i.key === key ? { ...i, ...change } : i)));
  }

  function sync() {
    setBatch({ ...stats.current });
  }

  async function run(key: string) {
    const file = files.current.get(key);
    const item = list.current.find((i) => i.key === key);
    if (!file || !item) return;

    patch(key, { state: "sending", progress: 0, note: undefined });
    try {
      let sent: UploadedPhoto;
      let smaller = false;
      try {
        sent = await uploadGalleryPhoto(item.galleryId, file, (p) => patch(key, { progress: p }));
      } catch (e) {
        // The server, or the web server in front of it, turned the file away for size: send a smaller copy instead.
        const tooBig = e instanceof SiteError && (e.status === 413 || (e.status === 422 && /required|failed to upload/i.test(e.errors.photo?.[0] ?? "")));
        if (!tooBig) throw e;
        const copy = await shrinkImage(file);
        if (copy === file) throw new SiteError("This picture is too big for our server. Try a smaller one.");
        patch(key, { progress: 0 });
        sent = await uploadGalleryPhoto(item.galleryId, copy, (p) => patch(key, { progress: p }));
        smaller = true;
      }
      files.current.delete(key);
      commit(list.current.filter((i) => i.key !== key));
      stats.current.done += 1;
      if (smaller) stats.current.shrunk += 1;
      latest.current.onUploaded(item.galleryId, sent, item.preview);
    } catch (e) {
      patch(key, { state: "failed", progress: 0, note: e instanceof Error ? e.message : "That picture could not be saved." });
      stats.current.failed += 1;
    }
    sync();
  }

  function pump() {
    while (active.current < AT_ONCE && queue.current.length > 0) {
      const key = queue.current.shift() as string;
      active.current += 1;
      void run(key).finally(() => {
        active.current -= 1;
        pump();
        if (active.current === 0 && queue.current.length === 0) latest.current.onFinished({ ...stats.current });
      });
    }
  }

  /** Starts sending. Returns anything the person should be told (skipped files, no room). */
  function add(gallery: { id: number; photoLimit: number; photoCount: number }, chosen: File[]): string[] {
    const notes: string[] = [];
    const usable = chosen.filter((f) => GALLERY_PHOTO_TYPES.test(f.type));
    const inFlight = list.current.filter((i) => i.galleryId === gallery.id && i.state !== "failed").length;
    const room = Math.max(0, gallery.photoLimit - gallery.photoCount - inFlight);
    const take = usable.slice(0, room);

    if (chosen.length > usable.length) notes.push(`${chosen.length - usable.length} skipped: only JPG, PNG and WebP pictures work.`);
    if (usable.length > take.length) notes.push(`${usable.length - take.length} not added: this project holds ${gallery.photoLimit} pictures.`);
    if (take.length === 0) return notes;

    // A new run starts when nothing is going on.
    if (active.current === 0 && queue.current.length === 0) stats.current = { total: 0, done: 0, failed: 0, shrunk: 0 };
    stats.current.total += take.length;

    const added = take.map((file): PendingUpload => {
      counter.current += 1;
      const key = `u${Date.now()}-${counter.current}`;
      files.current.set(key, file);
      queue.current.push(key);
      return { key, galleryId: gallery.id, name: file.name, preview: URL.createObjectURL(file), state: "waiting", progress: 0 };
    });
    commit([...list.current, ...added]);
    sync();
    pump();
    return notes;
  }

  function retry(key: string) {
    const item = list.current.find((i) => i.key === key);
    if (!item || item.state !== "failed") return;
    stats.current.failed = Math.max(0, stats.current.failed - 1);
    patch(key, { state: "waiting", progress: 0, note: undefined });
    queue.current.push(key);
    sync();
    pump();
  }

  function dismiss(key: string) {
    const item = list.current.find((i) => i.key === key);
    if (!item || item.state !== "failed") return;
    URL.revokeObjectURL(item.preview);
    files.current.delete(key);
    stats.current.total = Math.max(0, stats.current.total - 1);
    stats.current.failed = Math.max(0, stats.current.failed - 1);
    commit(list.current.filter((i) => i.key !== key));
    sync();
  }

  const busy = items.some((i) => i.state === "waiting" || i.state === "sending");
  const sending = items.reduce((sum, i) => sum + (i.state === "sending" ? i.progress : 0), 0);
  const overall = batch.total > 0 ? Math.min(1, (batch.done + batch.failed + sending) / batch.total) : 0;

  return { items, batch, busy, overall, add, retry, dismiss };
}
