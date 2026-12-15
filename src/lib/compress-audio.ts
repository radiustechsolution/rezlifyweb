"use client";


/** The few parts of ffmpeg.wasm used here. It is loaded from /vendor/ffmpeg at run time, so the bundler never sees it. */
type Ffmpeg = {
  load(config: { classWorkerURL: string; coreURL: string; wasmURL: string }): Promise<boolean>;
  on(event: "progress", callback: (e: { progress: number }) => void): void;
  createDir(path: string): Promise<boolean>;
  mount(fsType: string, options: { files: File[] }, mountPoint: string): Promise<boolean>;
  exec(args: string[]): Promise<number>;
  readFile(path: string): Promise<Uint8Array | string>;
  terminate(): void;
};

/** Recordings bigger than this are made smaller in the browser before they are sent (the server takes up to 100 MB). */
export const COMPRESS_ABOVE_BYTES = 95 * 1024 * 1024;

export const needsCompressing = (file: File) => file.size > COMPRESS_ABOVE_BYTES;

/**
 * Turns a recording into a small mono MP3 that is still clear for speech (16 kHz, 32 kbps, about 14 MB an hour).
 * It runs inside the page and nothing is sent anywhere. `onProgress` gets 0 to 1. Aborting the signal stops it.
 */
export async function compressForSpeech(file: File, opts: { onProgress?: (fraction: number) => void; signal?: AbortSignal } = {}): Promise<File> {
  const base = `${window.location.origin}/vendor/ffmpeg`;
  const { FFmpeg } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ `${base}/index.js`)) as { FFmpeg: new () => Ffmpeg };
  const ffmpeg = new FFmpeg();
  const stop = () => ffmpeg.terminate();
  opts.signal?.addEventListener("abort", stop);
  try {
    if (opts.signal?.aborted) throw new Error("Cancelled.");
    await ffmpeg.load({ classWorkerURL: `${base}/worker.js`, coreURL: `${base}/ffmpeg-core.js`, wasmURL: `${base}/ffmpeg-core.wasm` });
    ffmpeg.on("progress", ({ progress }) => opts.onProgress?.(Math.max(0, Math.min(1, progress))));

    // The file is read in place, not copied into memory first.
    await ffmpeg.createDir("/in");
    await ffmpeg.mount("WORKERFS", { files: [new File([file], "input")] }, "/in");
    const code = await ffmpeg.exec(["-i", "/in/input", "-vn", "-ac", "1", "-ar", "16000", "-b:a", "32k", "out.mp3"]);
    if (code !== 0) throw new Error("This recording could not be made smaller here.");

    const data = (await ffmpeg.readFile("out.mp3")) as Uint8Array;
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    opts.onProgress?.(1);
    const name = file.name.replace(/\.[^.]+$/, "") || "recording";
    return new File([copy], `${name}-small.mp3`, { type: "audio/mpeg" });
  } catch (e) {
    if (opts.signal?.aborted) throw new Error("Cancelled.");
    throw e instanceof Error && e.message ? e : new Error("This recording could not be made smaller here.");
  } finally {
    opts.signal?.removeEventListener("abort", stop);
    ffmpeg.terminate();
  }
}
