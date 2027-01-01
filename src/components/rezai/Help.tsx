"use client";

import { useState, useSyncExternalStore } from "react";
import { AI_HOST } from "@/lib/ai-host";
import { MAIN_ORIGIN } from "@/lib/meet-host";
import { useSavedTheme } from "./prefs";
import "./rezai.css";

const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: "Getting started",
    items: [
      ["What do I write in the box?", "Say what the website is for, in your own words: the name, what you do, where you are, and how people should reach you. The more you tell us, the less you have to change later."],
      ["Do I need an account?", "You can type your request first. To build it you sign in or create an account, and it is the same account you use on Rezlify. A new email address has to be confirmed before we build."],
      ["How long does a website take?", "Usually a few minutes. The page shows that it is working, and your websites are listed in the menu."],
      ["Can it have several pages?", "Yes. Name the pages you want, such as About, Services and Contact."],
    ],
  },
  {
    title: "Changing your website",
    items: [
      ["How do I change something?", "Open the website and type the change, for example “make the heading shorter” or “add a page for prices”. One change at a time works best."],
      ["I do not like the last change.", "Press Undo to go back to the version before it. Only a few earlier versions are kept."],
      ["What are the words in [brackets]?", "They are details we did not have, such as a phone number or a price. Tell us the real detail and we put it in. Check for them before you publish."],
      ["Can I add my own photos?", "Yes. Tap + in the message box and choose Use my photos. You can add up to 8 at a time, including your logo."],
      ["Can it follow a design I like?", "Yes. Tap +, choose Copy a look and add a screenshot. We follow its layout, colours and style, not its name, words or photos. It will be close, not an exact copy."],
    ],
  },
  {
    title: "Publishing",
    items: [
      ["How do I put it online?", "Open the website, press Publish and choose a name. Your website goes to that name followed by .sites.rezlify.com. Your email address must be confirmed."],
      ["I changed it after publishing.", "The online website stays as it was until you press Update live site."],
      ["How many can I publish?", "Up to 5 websites on one account."],
      ["Does deleting it here take it offline?", "No. Deleting removes it from Rezlify AI. A website you have published stays online."],
    ],
  },
  {
    title: "Limits and safety",
    items: [
      ["Is it free?", "You get some free credits each day, up to a limit each month. A new website uses more credits than a change, and changing words and photos by hand is free. When the free ones are used up you can wait, or buy credits in naira: a pack that lasts 12 months, or a monthly plan you can cancel."],
      ["Why was my request refused?", "We do not build pages that pretend to be another person or company, collect passwords or card details, or break the law."],
      ["Should I check what it writes?", "Yes. It can get things wrong. Read every page before you publish, and remove anything that is not true."],
    ],
  },
];

const never = () => () => {};

const FOOT: [string, [string, string][]][] = [
  ["Rezlify AI", [["Start building", "HOME"], ["Help", "HELP"]]],
  ["More from Rezlify", [["Studio", "https://studio.rezlify.com"], ["Events", "https://events.rezlify.com"], ["Meet", "https://meet.rezlify.com"], ["Marketplace", MAIN_ORIGIN]]],
  ["Support", [["Contact us", `${MAIN_ORIGIN}/contact`], ["Report a website", `${MAIN_ORIGIN}/report-website`]]],
  ["Legal", [["Terms", `${MAIN_ORIGIN}/terms`], ["Privacy", `${MAIN_ORIGIN}/privacy`]]],
];

/** Two soft lines in our colours that loop across the top of the page. */
function Ribbons() {
  return (
    <div className="ribbons" aria-hidden="true">
      <svg className="r1" viewBox="0 0 640 320" fill="none">
        <path d="M10 -50C90 90 210 138 360 132C470 128 556 104 548 68C541 34 478 26 462 62C440 112 482 186 545 232C575 254 610 268 650 276" stroke="url(#hg1)" strokeWidth="14" strokeLinecap="round" />
        <defs>
          <linearGradient id="hg1" x1="0" y1="0" x2="640" y2="300" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0fa66e" />
            <stop offset=".45" stopColor="#1dcf9f" />
            <stop offset=".75" stopColor="#19c3c9" />
            <stop offset="1" stopColor="#3b9bf0" />
          </linearGradient>
        </defs>
      </svg>
      <svg className="r2" viewBox="0 0 260 150" fill="none">
        <path d="M-20 12C30 22 42 80 18 108C-2 130-30 118-16 96C6 66 56 128 120 120C170 113 206 80 246 38" stroke="url(#hg2)" strokeWidth="14" strokeLinecap="round" />
        <defs>
          <linearGradient id="hg2" x1="0" y1="120" x2="250" y2="30" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3b9bf0" />
            <stop offset=".6" stopColor="#19c3c9" />
            <stop offset="1" stopColor="#1dcf9f" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

/** Rezlify AI's help. */
export function Help() {
  const theme = useSavedTheme();
  const [search, setSearch] = useState("");
  // On ai.rezlify.com the front page is "/"; on a developer's machine it is "/rezai".
  const home = useSyncExternalStore(never, () => (window.location.hostname === AI_HOST ? "/" : "/rezai"), () => "/");
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = GROUPS.map((g) => ({ ...g, items: g.items.filter(([q, a]) => words.every((w) => `${q} ${a}`.toLowerCase().includes(w))) })).filter((g) => g.items.length > 0);
  const id = (title: string) => title.toLowerCase().replace(/ /g, "-");
  const href = (to: string) => (to === "HOME" ? home : to === "HELP" ? "#top" : to);

  return (
    <div className={theme === "dark" ? "rzai dark" : "rzai"}>
      <div className="help" id="top">
        <nav className="hnav">
          <a className="brandname" href={home}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/rezai-mark.svg" alt="" width={24} height={24} />
            Rezlify AI
          </a>
          <div className="mid">
            {GROUPS.slice(0, 3).map((g) => (
              <a key={g.title} href={`#${id(g.title)}`}>
                {g.title}
              </a>
            ))}
          </div>
          <a className="pill solid" href={home}>
            Start building
          </a>
        </nav>

        <div className="hero">
          <Ribbons />
          <h1>
            Rezlify AI
            <br />
            Help
          </h1>
          <p>Short answers about making a website, changing it and putting it online. Search, or pick where to start.</p>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search, for example “publish”" aria-label="Search help" />
        </div>

        <div className="wrap" role="main">
          {words.length === 0 && (
            <>
              <div className="part">
                <small>Where to start</small>
                <h2>What would you like to do?</h2>
                <div className="bigs">
                  <a className="big one" href="#getting-started">
                    <b>Make a website</b>
                    <span>What to write, how long it takes and how many pages you can ask for.</span>
                    <em>Read this</em>
                  </a>
                  <a className="big two" href="#changing-your-website">
                    <b>Change a website</b>
                    <span>Ask for a change, undo one, and fill in the details we did not have.</span>
                    <em>Read this</em>
                  </a>
                </div>
              </div>

              <div className="part">
                <h2>Also good to know</h2>
                <div className="trio">
                  {[
                    ["Publishing", "Put it online at your own address and keep it up to date.", "#publishing"],
                    ["Credits", "Some are free each day. Buy a pack or a monthly plan when you need more.", "#limits-and-safety"],
                    ["Safety", "What we will not build, and what to check before you publish.", "#limits-and-safety"],
                  ].map(([name, line, to]) => (
                    <a key={name} href={to}>
                      <b>{name}</b>
                      <span>{line}</span>
                      <em>Read more &rarr;</em>
                    </a>
                  ))}
                </div>
              </div>
            </>
          )}

          {found.map((g) => (
            <div className="part answers" key={g.title} id={id(g.title)}>
              <h2>{g.title}</h2>
              <div>
                {g.items.map(([q, a]) => (
                  <details key={q} open={words.length > 0 || undefined}>
                    <summary>{q}</summary>
                    <p>{a}</p>
                  </details>
                ))}
              </div>
            </div>
          ))}
          {found.length === 0 && <p className="nothing">Nothing matches that. Try another word, or ask us below.</p>}

          <div className="part end">
            <h2>Still stuck?</h2>
            <a className="pill solid" href={`${MAIN_ORIGIN}/contact`}>
              Contact us
            </a>
            <a className="textlink" href={`${MAIN_ORIGIN}/report-website`}>
              Report a website &rarr;
            </a>
          </div>
        </div>

        <div className="hfoot">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rezai-mark.svg" alt="Rezlify AI" width={32} height={32} />
          {FOOT.map(([title, links]) => (
            <div key={title}>
              <h3>{title}</h3>
              {links.map(([name, to]) => (
                <a key={name} href={href(to)}>
                  {name}
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
