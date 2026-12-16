"use client";

import { siteHeaders } from "./site-current";
import { call, json, SiteError } from "./site-builder";

/** One recording in a person's audio library, as the API sends it. */
export type SiteAudio = {
  id: number;
  title: string;
  originalName: string | null;
  status: "processing" | "ready" | "failed";
  error: string | null;
  seconds: number | null;
  originalBytes: number;
  playBytes: number;
  /** The address that plays on a website. Empty until the recording is ready. */
  url: string | null;
  /** The upload and the playing copy are different files, so both can be downloaded. */
  hasOriginal: boolean;
  /** Set while the recording has a public page. It is the end of its link. */
  shareToken?: string | null;
  createdAt: string;
};

export type AudioLibrary = { list: SiteAudio[]; usedBytes: number; quotaBytes: number; maxBytes: number; converter: boolean };

/** What the file picker should offer. */
export const AUDIO_ACCEPT = ".mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.webm,.mp4,.3gp,.amr,.flac,.wma,audio/*";

export async function fetchAudios(): Promise<AudioLibrary> {
  const r = await call<{ data: SiteAudio[]; meta: Omit<AudioLibrary, "list"> }>("/api/me/site/audios");
  return { list: r.data, ...r.meta };
}

export const renameAudio = (id: number, title: string) => call<{ data: SiteAudio }>(`/api/me/site/audios/${id}`, json("PATCH", { title })).then((r) => r.data);
export const deleteAudio = (id: number) => call<unknown>(`/api/me/site/audios/${id}`, json("DELETE"));
/** Turns the public page of a recording on or off. */
export const shareAudio = (id: number, on: boolean) => call<{ data: Record<string, unknown> }>(`/api/me/site/audios/${id}/share`, json("PUT", { on })).then((r) => (r.data.shareToken ?? r.data.share_token ?? null) as string | null);

export const getAudio = (id: number) => call<{ data: SiteAudio }>(`/api/me/site/audios/${id}`).then((r) => r.data);

/** Where a recording downloads from: its MP3 (play) or exactly what was uploaded (original). */
export const audioDownload = (id: number, file: "play" | "original") => `/api/me/site/audios/${id}/download?file=${file}`;

export const formatBytes = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(1)} GB` : n >= 1024 ** 2 ? `${(n / 1024 ** 2).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export function formatLength(seconds: number | null): string {
  if (!seconds) return "";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Sends one piece. Rejects with a SiteError: status 0 is the connection, -1 is a cancel. */
function sendPiece(id: string, index: number, piece: Blob, onProgress: (loaded: number) => void, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", `/api/me/site/audios/uploads/${id}/${index}`);
    xhr.setRequestHeader("Accept", "application/json");
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    for (const [name, value] of Object.entries(siteHeaders())) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded);
    xhr.onerror = () => reject(new SiteError("No internet connection.", 0));
    xhr.onabort = () => reject(new SiteError("The upload was cancelled.", -1));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let message = "That piece did not send.";
      try {
        message = JSON.parse(xhr.responseText)?.message ?? message;
      } catch {
        // Not JSON (for example a 413 page): the status says what happened.
      }
      reject(new SiteError(message, xhr.status));
    };
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(piece);
  });
}

/**
 * Uploads a recording in small pieces (a web page cannot send 100 MB in one request), then asks the server to join them.
 * A piece that fails because of the connection is tried again a few times. `onProgress` gets a number from 0 to 1.
 */
export async function uploadAudio(file: File, opts: { title?: string; onProgress?: (fraction: number) => void; signal?: AbortSignal } = {}): Promise<SiteAudio> {
  const started = await call<{ data: { id: string; chunkSize: number; chunks: number } }>("/api/me/site/audios/uploads", json("POST", { name: file.name, size: file.size, ...(opts.title ? { title: opts.title } : {}) }));
  const { id, chunkSize, chunks } = started.data;
  let done = 0;

  for (let i = 0; i < chunks; i++) {
    const piece = file.slice(i * chunkSize, Math.min(file.size, (i + 1) * chunkSize));
    for (let attempt = 1; ; attempt++) {
      try {
        await sendPiece(id, i, piece, (loaded) => opts.onProgress?.(Math.min(1, (done + loaded) / file.size)), opts.signal);
        break;
      } catch (e) {
        const err = e instanceof SiteError ? e : new SiteError("The upload failed.");
        if (err.status === -1 || attempt >= 4 || (err.status !== 0 && err.status < 500)) throw err;
        await wait(1000 * attempt);
      }
    }
    done += piece.size;
    opts.onProgress?.(done / file.size);
  }

  const r = await call<{ data: SiteAudio }>(`/api/me/site/audios/uploads/${id}/complete`, json("POST", {}));
  return r.data;
}

/** Waits for a recording that is being converted, checking every few seconds. Resolves with its final state. */
export async function waitForAudio(audio: SiteAudio, signal?: AbortSignal): Promise<SiteAudio> {
  let now = audio;
  for (let i = 0; i < 400 && now.status === "processing"; i++) {
    if (signal?.aborted) return now;
    await wait(3000);
    now = await getAudio(audio.id).catch(() => now);
  }
  return now;
}
