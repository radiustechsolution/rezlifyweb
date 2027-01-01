"use client";

import { useState } from "react";
import { mainHref } from "@/lib/ai-host";
import type { RezProfile } from "@/lib/rezai";

const ROLES = [
  ["business", "Business owner"],
  ["creator", "Creator"],
  ["designer", "Designer"],
  ["developer", "Developer"],
  ["church_ngo", "Church or NGO"],
  ["sales", "Sales or marketing"],
  ["student", "Student"],
  ["other", "Something else"],
] as const;

const TEAMS = [
  ["1", "Just me"],
  ["2-9", "2 to 9"],
  ["10-49", "10 to 49"],
  ["50-199", "50 to 199"],
  ["200+", "200 or more"],
] as const;

const TITLES = ["Light or dark?", "Your emails", "What best describes you?", "How big is your team?"];

export type Choices = Omit<RezProfile, "done">;

/** Four quick screens for someone new, straight on the background. Each can be skipped. */
export function Setup({ start, onTheme, onDone }: { start: Choices; onTheme: (theme: Choices["theme"]) => void; onDone: (choices: Choices) => void }) {
  const [at, setAt] = useState(0);
  const [choices, setChoices] = useState(start);

  const go = (next: Partial<Choices> = {}) => {
    const all = { ...choices, ...next };
    setChoices(all);
    if (at < TITLES.length - 1) setAt(at + 1);
    else onDone(all);
  };

  return (
    <section className="setup">
      <div className="setupin" key={at}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/rezai-mark.svg" alt="" width={50} height={50} />
        <h1>{TITLES[at]}</h1>

        {at === 0 && (
          <div className="themes" role="radiogroup" aria-label="Theme">
            {(["light", "dark"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={choices.theme === t}
                className={`theme ${t}`}
                onClick={() => {
                  setChoices({ ...choices, theme: t });
                  onTheme(t);
                }}
              >
                {/* A small picture of the building screen in this style. */}
                <span className="mini" aria-hidden="true">
                  <span className="side">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/rezai-mark.svg" alt="" width={9} height={9} />
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="page" />
                </span>
                {t === "light" ? "Light" : "Dark"}
              </button>
            ))}
          </div>
        )}

        {at === 1 && (
          <div className="news">
            <h2>News from Rezlify</h2>
            <p>Once in a while: what is new in Rezlify and any special offers.</p>
            <label>
              <input type="checkbox" checked={!choices.news} onChange={(e) => setChoices({ ...choices, news: !e.target.checked })} />
              <span>No news or offers, please.</span>
            </label>
            <p>Messages about your account, such as sign-in codes and payment receipts, will still reach you. Change this any time from the menu.</p>
            <p>
              Read our{" "}
              <a href={mainHref("/privacy")} target="_blank" rel="noreferrer">
                Privacy Policy
              </a>{" "}
              <span aria-hidden="true">↗</span>
            </p>
          </div>
        )}

        {at === 2 && (
          <div className="tiles">
            {ROLES.map(([value, name]) => (
              <button key={value} type="button" aria-pressed={choices.role === value} onClick={() => go({ role: value })}>
                {name}
              </button>
            ))}
          </div>
        )}

        {at === 3 && (
          <div className="tiles">
            {TEAMS.map(([value, name]) => (
              <button key={value} type="button" aria-pressed={choices.team === value} onClick={() => go({ team: value })}>
                {name}
              </button>
            ))}
          </div>
        )}

        {at < 2 ? (
          <button type="button" className="go" onClick={() => go()}>
            Next
          </button>
        ) : (
          <button type="button" className="quiet" onClick={() => go()}>
            Skip
          </button>
        )}
      </div>
    </section>
  );
}
