"use client";

import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/session";
import { buildsLeft, type RezList, type RezProject } from "@/lib/rezai";
import { AccountMenu } from "./AccountMenu";
import { Composer } from "./Composer";
import { KINDS } from "./kinds";
import { Tray, type Pictures } from "./pictures";
import { Flakes, inSeason, OnTheBox } from "./Season";
import { SideMenu } from "./SideMenu";
import { Tools } from "./Tools";
import { FOR, products, TopMenu } from "./TopMenu";

const IDEAS = [
  "I need a website for my tech company…",
  "I need a landing page for my savings app…",
  "I need a website for my hair salon in Akure…",
  "I need a website for our church…",
  "I need a portfolio for my photography…",
];

/** The box types out ideas by itself, so people see what they can ask for. */
function useTypedIdeas() {
  const [typed, setTyped] = useState(IDEAS[0]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let idea = 0;
    let n = 0;
    let back = false;
    let timer = 0;
    const tick = () => {
      const line = IDEAS[idea];
      n += back ? -2 : 1;
      setTyped(`${line.slice(0, Math.max(0, n))}|`);
      let wait = back ? 18 : 48;
      if (!back && n >= line.length) {
        back = true;
        wait = 1600;
      } else if (back && n <= 0) {
        back = false;
        n = 0;
        idea = (idea + 1) % IDEAS.length;
        wait = 250;
      }
      timer = window.setTimeout(tick, wait);
    };
    timer = window.setTimeout(tick, 400);
    return () => window.clearTimeout(timer);
  }, []);
  return typed;
}

/** The first page: one box, signed in or not. */
export function Front(props: {
  user: SessionUser | null;
  list: RezList | null;
  text: string;
  pictures: Pictures;
  onText: (v: string) => void;
  busy: boolean;
  note: React.ReactNode;
  onSend: () => void;
  onAuth: (mode: "signin" | "signup") => void;
  onSwitch: () => void;
  onMore: () => void;
  onOpen: (p: RezProject) => void;
  onDelete: (p: RezProject) => void;
}) {
  const { user } = props;
  const [menu, setMenu] = useState(false);
  const placeholder = useTypedIdeas();
  // This page only draws in the browser, so today's date is the visitor's own.
  const [festive] = useState(() => inSeason());

  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);

  const brand = (
    <span className="brandname">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/rezai-mark.svg" alt="" width={28} height={28} />
      Rezlify AI
    </span>
  );

  return (
    <section className="front">
      <div className="hills" aria-hidden="true" />
      {festive ? <Flakes /> : <div className="snow" aria-hidden="true" />}

      <nav className="top">
        <div className="side">
          <button className={user ? "icon" : "icon narrow"} aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(true)}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          {brand}
        </div>
        <TopMenu onPick={props.onText} />
        <div className="side">
          {user ? (
            <AccountMenu user={user} onWebsites={() => setMenu(true)} onSwitch={props.onSwitch} />
          ) : (
            <>
              <button className="plain" onClick={() => props.onAuth("signin")}>
                Sign in
              </button>
              <button className="plain dark" onClick={() => props.onAuth("signup")}>
                Start free
              </button>
            </>
          )}
        </div>
      </nav>

      <div className="centre">
        <h1>Say it. See your website.</h1>
        <p>Tell us about your business, church or idea. We write the pages.</p>
        {props.note}
        <div className="boxwrap">
          {festive && <OnTheBox />}
          <Composer
            value={props.text}
            onValue={props.onText}
            disabled={props.busy || props.pictures.uploading || !props.text.trim()}
            placeholder={props.pictures.hasLook ? "What is this website for?" : placeholder}
            onSubmit={props.onSend}
            tray={<Tray pictures={props.pictures} />}
            tools={<Tools guest={!user} pictures={props.pictures} text={props.text} onText={props.onText} onSignIn={() => props.onAuth("signin")} />}
          />
        </div>
        {user && (
          <>
            <div className="chips">
              {KINDS.map((k) => (
                <button key={k.name} onClick={() => props.onText(k.ask)}>
                  {k.name}
                </button>
              ))}
            </div>
            {props.list && (
              <p className="free">
                {buildsLeft(props.list)}
                {props.list.offer && props.list.left_today < 1 && !props.list.paid_left && (
                  <button type="button" onClick={props.onMore}>
                    Get more
                  </button>
                )}
              </p>
            )}
          </>
        )}
      </div>

      {menu && user && <SideMenu user={user} list={props.list} onClose={() => setMenu(false)} onNew={() => props.onText("")} onOpen={props.onOpen} onDelete={props.onDelete} />}
      {menu && !user && (
        <>
          <div className="scrim" onClick={() => setMenu(false)} />
          <nav className="drawer" aria-label="Menu">
            {brand}
              <div className="scroll">
                <h2>Made for</h2>
                {FOR.map(([name, , ask]) => (
                  <button
                    key={name}
                    className="item"
                    onClick={() => {
                      setMenu(false);
                      props.onText(ask);
                    }}
                  >
                    {name}
                  </button>
                ))}
                <h2>More from Rezlify</h2>
                {products().map(([name, , href]) => (
                  <a key={name} className="item" href={href}>
                    {name}
                  </a>
                ))}
              </div>
          </nav>
        </>
      )}
    </section>
  );
}
