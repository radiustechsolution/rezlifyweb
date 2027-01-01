"use client";

import { useState, useSyncExternalStore } from "react";
import { AI_HOST } from "@/lib/ai-host";
import { MAIN_ORIGIN } from "@/lib/meet-host";
import { Flakes, inSeason } from "./Season";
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
      ["Can I add my own photos?", "Not yet. The pages use stock photos for now."],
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
      ["Is it free?", "Building is free for now, with a set number of builds and changes each day. The front page shows how many you have left."],
      ["Why was my request refused?", "We do not build pages that pretend to be another person or company, collect passwords or card details, or break the law."],
      ["Should I check what it writes?", "Yes. It can get things wrong. Read every page before you publish, and remove anything that is not true."],
    ],
  },
];

const never = () => () => {};

/** Rezlify AI's help, in the same look as its front page. */
export function Help() {
  const theme = useSavedTheme();
  const [search, setSearch] = useState("");
  // On ai.rezlify.com the front page is "/"; on a developer's machine it is "/rezai".
  const home = useSyncExternalStore(never, () => (window.location.hostname === AI_HOST ? "/" : "/rezai"), () => "/");
  const festive = useSyncExternalStore(never, () => inSeason(), () => false);
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = GROUPS.map((g) => ({ ...g, items: g.items.filter(([q, a]) => words.every((w) => `${q} ${a}`.toLowerCase().includes(w))) })).filter((g) => g.items.length > 0);

  return (
    <div className={theme === "dark" ? "rzai dark" : "rzai"}>
      <div className="help">
        <div className="helphead">
          <div className="hills" aria-hidden="true" />
          {festive ? <Flakes /> : <div className="snow" aria-hidden="true" />}
          <nav className="top">
            <a className="brandname" href={home}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/rezai-mark.svg" alt="" width={28} height={28} />
              Rezlify AI
            </a>
            <a className="plain dark" href={home}>
              Start building
            </a>
          </nav>
          <div className="lead">
            <h1>How can we help?</h1>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search, for example “publish”" aria-label="Search help" />
          </div>
        </div>

        <div className="helpbody" role="main">
          {found.map((g) => (
            <div className="group" key={g.title}>
              <h2>{g.title}</h2>
              {g.items.map(([q, a]) => (
                <details key={q} open={words.length > 0 || undefined}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          ))}
          {found.length === 0 && <p className="nothing">Nothing matches that. Try another word, or ask us below.</p>}

          <div className="stuck">
            <h2>Still stuck?</h2>
            <p>Tell us what happened and we will look at it.</p>
            <a className="plain dark" href={`${MAIN_ORIGIN}/contact`}>
              Contact us
            </a>
            <a className="plain" href={`${MAIN_ORIGIN}/report-website`}>
              Report a website
            </a>
          </div>
          <div className="foot">
            <a href={`${MAIN_ORIGIN}/terms`}>Terms</a>
            <a href={`${MAIN_ORIGIN}/privacy`}>Privacy</a>
            <a href={MAIN_ORIGIN}>Rezlify</a>
          </div>
        </div>
      </div>
    </div>
  );
}
