"use client";

import { useState } from "react";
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

const TITLES = ["Light or dark?", "News from us", "What best describes you?", "How big is your team?"];

export type Choices = Omit<RezProfile, "done">;

/** Four quick screens for someone new. Each can be skipped. */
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
    <section className="ask">
      <div className="hills" aria-hidden="true" />
      <div className="askin">
        <div className="qcard setup" key={at}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rezai-mark.svg" alt="" width={44} height={44} />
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
                  <i aria-hidden="true" />
                  {t === "light" ? "Light" : "Dark"}
                </button>
              ))}
            </div>
          )}

          {at === 1 && (
            <div className="news">
              <p>Now and then we send word of new things in Rezlify.</p>
              <label>
                <input type="checkbox" checked={!choices.news} onChange={(e) => setChoices({ ...choices, news: !e.target.checked })} />
                <span>No thanks, only email me about my account.</span>
              </label>
              <p className="small">You can change this later in the menu.</p>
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
        <div className="steps" aria-label={`Step ${at + 1} of ${TITLES.length}`}>
          {TITLES.map((t, i) => (
            <i key={t} className={i === at ? "on" : undefined} />
          ))}
        </div>
      </div>
    </section>
  );
}
