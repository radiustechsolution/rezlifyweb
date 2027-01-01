"use client";

import { useContext, useState } from "react";
import { aiHref } from "@/lib/ai-host";
import { signOut, type SessionUser } from "@/lib/session";
import { Icon } from "./Icon";
import { OpenSettings, Prefs } from "./prefs";
import { useAway } from "./useAway";

/** Their photo from Google (or the one they uploaded), with a letter when there is none. */
export function Face({ user, size }: { user: SessionUser; size: number }) {
  const [broken, setBroken] = useState(false);
  if (user.avatarUrl && !broken) {
    // Google refuses some photo requests that say where they come from.
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="face" src={user.avatarUrl} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
  }
  return (
    <span className="face" style={{ width: size, height: size }}>
      {user.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

/** The picture at the top right, and what it opens. */
export function AccountMenu({ user, onWebsites, onSwitch }: { user: SessionUser; onWebsites: () => void; onSwitch: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useAway<HTMLDivElement>(open, () => setOpen(false));
  const prefs = useContext(Prefs);
  const openSettings = useContext(OpenSettings);

  return (
    <div className="account" ref={box}>
      <button className="facebutton" aria-label="Your account" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Face user={user} size={34} />
      </button>
      {open && (
        <div className="ws-pop">
          <div className="whoami">
            <Face user={user} size={38} />
            <span>
              <b>{user.name}</b>
              <small>{user.email}</small>
            </span>
          </div>
          {prefs && (
            <div className="looks" role="radiogroup" aria-label="Appearance">
              <span>Appearance</span>
              {(["light", "dark"] as const).map((t) => (
                <button key={t} type="button" role="radio" aria-checked={prefs.profile.theme === t} onClick={() => prefs.change({ theme: t })}>
                  {t === "light" ? "Light" : "Dark"}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => {
              setOpen(false);
              onWebsites();
            }}
          >
            <Icon name="panel" />
            My websites
          </button>
          <button
            onClick={() => {
              setOpen(false);
              openSettings();
            }}
          >
            <Icon name="settings" />
            Settings
          </button>
          <a href={aiHref("/help")}>
            <Icon name="help" />
            Help
          </a>
          <hr />
          <button
            onClick={() => {
              setOpen(false);
              onSwitch();
            }}
          >
            <Icon name="reload" />
            Switch account
          </button>
          <button
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
          >
            <Icon name="out" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
