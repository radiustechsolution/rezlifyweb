/** "Bring your own code": the owner's hosted websites, through our /api/me/hosted-sites routes. */

import { zipFiles } from "./hosted-zip";

export const HOSTED_MAX_BYTES = 30 * 1024 * 1024;

export type HostedVersion = { number: number; source: "paste" | "upload"; files: number; bytes: number; created_at: string };

export type HostedSite = {
  id: string;
  name: string;
  url: string;
  status: "live" | "taken_down" | "removed";
  live_version: number | null;
  removed_reason: string | null;
  updated_at: string;
  versions?: HostedVersion[];
};

export type HostedList = { sites: HostedSite[]; limit: number; domain: string };

export class HostedError extends Error {
  constructor(
    message: string,
    public code = "",
  ) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/me/hosted-sites${path}`, { cache: "no-store", ...init });
  } catch {
    throw new HostedError("We couldn't connect. Check your internet and try again.");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const first = json?.errors ? (Object.values(json.errors)[0] as string[])?.[0] : null;
    throw new HostedError(first ?? json?.message ?? "Something went wrong. Please try again.", json?.code ?? "");
  }
  return json.data as T;
}

const post = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const listHosted = () => call<HostedList>("");
export const getHosted = (id: string) => call<HostedSite>(`/${id}`);
export const checkAddress = (name: string) => call<{ free: boolean; message: string }>(`/check?name=${encodeURIComponent(name)}`);
export const restoreHosted = (id: string, version: number) => call<HostedSite>(`/${id}/versions/${version}/restore`, post({}));
export const takeDownHosted = (id: string) => call<HostedSite>(`/${id}/take-down`, post({}));

export const deleteHosted = (id: string) => call<{ deleted: boolean }>(`/${id}`, { method: "DELETE" });

export type Content = { code: string } | { upload: string };

export const createHosted = (name: string, content: Content) => call<HostedSite>("", post({ name, ...content }));
export const updateHosted = (id: string, content: Content) => call<HostedSite>(`/${id}/versions`, post(content));

/** Sends a file in small pieces and returns the upload's id. */
export async function sendFile(file: Blob, name: string, onProgress: (fraction: number) => void): Promise<string> {
  const { id, chunk_size, chunks } = await call<{ id: string; chunk_size: number; chunks: number }>("/uploads", post({ name, size: file.size }));
  for (let i = 0; i < chunks; i++) {
    const piece = file.slice(i * chunk_size, Math.min(file.size, (i + 1) * chunk_size));
    for (let attempt = 1; ; attempt++) {
      try {
        await call(`/uploads/${id}/${i}`, { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: piece });
        break;
      } catch (e) {
        if (attempt >= 3) throw e;
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }
    onProgress((i + 1) / chunks);
  }
  return id;
}

/** "65.8 MB", rounded up so a size just over the limit never reads as the limit. */
export const megabytes = (bytes: number) => `${(Math.ceil((bytes / 1048576) * 10) / 10).toFixed(1)} MB`;
const tooBig = (bytes: number) => new HostedError(`Your website is ${megabytes(bytes)}. The limit is 30 MB.`);

/** A chosen folder, packed as a zip. Tool folders and hidden files stay on the computer. */
export async function packFolder(files: File[]): Promise<{ blob: Blob; count: number }> {
  let picked = files
    .map((file) => ({ file, path: file.webkitRelativePath.split("/").slice(1).join("/") || file.name }))
    .filter(({ path }) => !path.split("/").some((part) => part.startsWith(".") || part === "node_modules"));

  // A project that has been built: send only what was built.
  const has = (path: string) => picked.some((p) => p.path === path);
  if (has("package.json")) {
    const built = ["dist", "build", "out"].find((folder) => has(`${folder}/index.html`));
    if (built) picked = picked.filter((p) => p.path.startsWith(`${built}/`)).map((p) => ({ ...p, path: p.path.slice(built.length + 1) }));
    else if (has("vite.config.js") || has("vite.config.ts") || has("next.config.js") || has("next.config.ts") || has("next.config.mjs")) {
      throw new HostedError('This project needs building first. Build it, then upload the "dist" folder.');
    }
  }

  const size = picked.reduce((sum, p) => sum + p.file.size, 0);
  if (size > HOSTED_MAX_BYTES) throw tooBig(size);
  const entries = await Promise.all(picked.map(async (p) => ({ path: p.path, bytes: new Uint8Array(await p.file.arrayBuffer()) })));
  const blob = zipFiles(entries);
  if (blob.size > HOSTED_MAX_BYTES) throw tooBig(blob.size);

  return { blob, count: entries.length };
}
