"use client";

import { useContext, useEffect, useState } from "react";
import { signOut, type SessionUser } from "@/lib/session";
import { aiHref, mainHref } from "@/lib/ai-host";
import { shortTitle, type RezList, type RezProject, creditsLeft } from "@/lib/rezai";
import { Icon } from "./Icon";
import { OpenSettings } from "./prefs";

/** The side menu of someone signed in: start, search and open websites. */
export function SideMenu({ user, list, current, onClose, onNew, onOpen, onDelete }: { user: SessionUser; list: RezList | null; current?: string; onClose: () => void; onNew: () => void; onOpen: (p: RezProject) => void; onDelete: (p: RezProject) => void }) {
  const [search, setSearch] = useState("");
  const openSettings = useContext(OpenSettings);
  const projects = (list?.projects ?? []).filter((p) => `${p.title} ${p.site?.name ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()));

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <nav className="drawer" aria-label="Menu">
        <span className="brandname">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rezai-mark.svg" alt="" width={28} height={28} />
          Rezlify AI
        </span>
        <button
          className="item"
          onClick={() => {
            onClose();
            onNew();
          }}
        >
          <Icon name="new" />
          New website
        </button>
        <label className="find">
          <Icon name="search" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your websites" aria-label="Search your websites" />
        </label>
        <h2>My websites</h2>
        <ul>
          {projects.map((p) => (
            <li key={p.id} className={p.id === current ? "on" : undefined}>
              <button
                className="open"
                onClick={() => {
                  onClose();
                  onOpen(p);
                }}
              >
                <i aria-hidden="true">{shortTitle(p.title).slice(0, 1).toUpperCase()}</i>
                <span>
                  <b>{shortTitle(p.title)}</b>
                  <small>{p.status === "working" ? "Being built" : p.site ? p.site.url.replace("https://", "") : "Not published"}</small>
                </span>
              </button>
              <button className="remove" aria-label={`Delete ${shortTitle(p.title)}`} title="Delete" onClick={() => onDelete(p)}>
                <Icon name="bin" />
              </button>
            </li>
          ))}
          {projects.length === 0 && <li className="none">{search ? "No website matches that." : "Nothing here yet."}</li>}
        </ul>
        {list && <p className="left">{creditsLeft(list)}</p>}
        <button
          className="item"
          onClick={() => {
            onClose();
            openSettings();
          }}
        >
          <Icon name="settings" />
          Settings
        </button>
        <a className="item" href={aiHref("/help")}>
          <Icon name="help" />
          Help
        </a>
        <a className="item" href={mainHref("/")}>
          <Icon name="home" />
          Go to Rezlify
        </a>
        <div className="who">
          <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
          <b>{user.name}</b>
          <button
            onClick={() => {
              onClose();
              void signOut();
            }}
          >
            Sign out
          </button>
        </div>
      </nav>
    </>
  );
}
