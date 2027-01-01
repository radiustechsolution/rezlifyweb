"use client";

import { useContext, useRef, useState } from "react";
import { aiHref } from "@/lib/ai-host";
import { refreshSession, signOut, type SessionUser } from "@/lib/session";
import { Face } from "./AccountMenu";
import { Prefs } from "./prefs";

async function call(url: string, init: RequestInit) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const first = Object.values((data?.errors ?? {}) as Record<string, string[]>)[0]?.[0];
    throw new Error(first ?? data?.message ?? "Something went wrong. Please try again.");
  }
  return data;
}

const json = (method: string, body: unknown): RequestInit => ({ method, headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** A smaller copy of the photo, so that it uploads quickly. */
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], "avatar.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

/** One thing at a time, with what happened written under it. */
function useTask() {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ bad: boolean; text: string } | null>(null);
  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    setSaid(null);
    try {
      const text = await work();
      if (text) setSaid({ bad: false, text });
    } catch (e) {
      setSaid({ bad: true, text: e instanceof Error ? e.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  };
  const note = said && (
    <p className={said.bad ? "said bad" : "said"} role="status">
      {said.text}
    </p>
  );
  return { busy, run, note };
}

/** Rezlify AI's own account settings. It is the same account as on Rezlify. */
export function Settings({ user, onBack }: { user: SessionUser; onBack: () => void }) {
  const prefs = useContext(Prefs);
  const picker = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user.name);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const details = useTask();
  const photo = useTask();
  const password = useTask();

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    void details.run(async () => {
      // The other details are sent back as they are, or saving would clear them.
      await call("/api/me/profile", json("PATCH", { name: name.trim(), phone: user.phone, bio: user.bio ?? null, state: user.state ?? null, city: user.city ?? null }));
      await refreshSession();
      return "Saved.";
    });
  };

  const upload = (file: File | undefined) => {
    if (!file) return;
    void photo.run(async () => {
      const data = new FormData();
      data.append("photo", await shrink(file));
      await call("/api/me/avatar", { method: "POST", body: data });
      await refreshSession();
      if (picker.current) picker.current.value = "";
      return "Your photo is changed.";
    });
  };

  const savePassword = (e: React.FormEvent) => {
    e.preventDefault();
    void password.run(async () => {
      const done = await call("/api/me/password", json("POST", { current_password: user.hasPassword ? current : undefined, password: next }));
      await refreshSession();
      setCurrent("");
      setNext("");
      return done.message ?? "Saved.";
    });
  };

  return (
    <section className="settings">
      <nav className="snav">
        <button type="button" className="brandname" onClick={onBack}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rezai-mark.svg" alt="" width={24} height={24} />
          Rezlify AI
        </button>
        <button type="button" className="spill" onClick={onBack}>
          Back
        </button>
      </nav>

      <div className="swrap">
        <h1>Settings</h1>

        <div className="spart">
          <h2>Your details</h2>
          <div>
            <div className="photo">
              <Face user={user} size={64} />
              <button type="button" className="spill" disabled={photo.busy} onClick={() => picker.current?.click()}>
                {photo.busy ? "Please wait…" : "Change photo"}
              </button>
              {user.hasUploadedAvatar && (
                <button
                  type="button"
                  className="slink"
                  disabled={photo.busy}
                  onClick={() =>
                    void photo.run(async () => {
                      await call("/api/me/avatar", { method: "DELETE" });
                      await refreshSession();
                      return "Photo removed.";
                    })
                  }
                >
                  Remove
                </button>
              )}
              <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label="Choose a photo" onChange={(e) => upload(e.target.files?.[0])} />
            </div>
            {photo.note}
            <form onSubmit={saveName}>
              <label>
                <span>Name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} disabled={user.isVerified} required minLength={2} maxLength={80} autoComplete="name" />
              </label>
              {user.isVerified && <p className="hint">Your name matches your verified ID, so it cannot be changed.</p>}
              <label>
                <span>Email</span>
                <input value={user.email} disabled />
              </label>
              {details.note}
              {!user.isVerified && (
                <button className="spill solid" disabled={details.busy || name.trim().length < 2 || name.trim() === user.name}>
                  {details.busy ? "Saving…" : "Save name"}
                </button>
              )}
            </form>
          </div>
        </div>

        <div className="spart">
          <h2>{user.hasPassword ? "Password" : "Set a password"}</h2>
          <form onSubmit={savePassword}>
            {!user.hasPassword && <p className="hint">You sign in with Google. A password lets you sign in with your email too.</p>}
            {user.hasPassword && (
              <label>
                <span>Current password</span>
                <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
              </label>
            )}
            <label>
              <span>New password</span>
              <input type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} autoComplete="new-password" />
            </label>
            <p className="hint">At least 8 characters, with a letter and a number. Other devices are signed out.</p>
            {password.note}
            <button className="spill solid" disabled={password.busy || next.length < 8 || (user.hasPassword && !current)}>
              {password.busy ? "Saving…" : user.hasPassword ? "Change password" : "Set password"}
            </button>
          </form>
        </div>

        {prefs && (
          <div className="spart">
            <h2>Preferences</h2>
            <div>
              <div className="looks" role="radiogroup" aria-label="Appearance">
                <span>Appearance</span>
                {(["light", "dark"] as const).map((t) => (
                  <button key={t} type="button" role="radio" aria-checked={prefs.profile.theme === t} onClick={() => prefs.change({ theme: t })}>
                    {t === "light" ? "Light" : "Dark"}
                  </button>
                ))}
              </div>
              <label className="tick">
                <input type="checkbox" checked={prefs.profile.news} onChange={(e) => prefs.change({ news: e.target.checked })} />
                <span>Email me news and offers from Rezlify</span>
              </label>
            </div>
          </div>
        )}

        <div className="spart">
          <h2>This device</h2>
          <div>
            <button type="button" className="spill" onClick={() => void signOut()}>
              Sign out
            </button>
            <p className="hint">
              Need help? <a href={aiHref("/help")}>Read the answers</a>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
