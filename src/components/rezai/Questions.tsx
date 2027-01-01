"use client";

import { useState } from "react";

type Question = {
  /** How the answer is written into the request. */
  label: string;
  ask: string;
  options?: [name: string, about: string][];
  /** Shown in the box for an answer in the person's own words. */
  own: string;
};

const QUESTIONS: Question[] = [
  {
    label: "Look and feel",
    ask: "How should it feel?",
    own: "Or describe it yourself",
    options: [
      ["Clean and simple", "Plenty of space and calm colours."],
      ["Bold and modern", "Strong colours and big headings."],
      ["Warm and friendly", "Soft, welcoming, focused on people."],
      ["Elegant", "Refined and quiet, for a premium feel."],
    ],
  },
  {
    label: "Colour",
    ask: "Which colour should lead?",
    own: "Or name your colours",
    options: [
      ["Choose for me", "We pick what suits your work."],
      ["Green", "Fresh and trustworthy."],
      ["Blue", "Steady and professional."],
      ["Black and white", "Let your photos do the talking."],
    ],
  },
  {
    label: "Main thing visitors should do",
    ask: "What should visitors do?",
    own: "Or say it yourself",
    options: [
      ["Chat on WhatsApp", "The quickest way to reach you."],
      ["Call", "They ring you."],
      ["Send a message", "They tell you what they need."],
      ["Visit", "They find your address and come."],
    ],
  },
  {
    label: "Size",
    ask: "How big should it be?",
    own: "Or list the pages you want",
    options: [
      ["Several pages", "Home, about, services and contact."],
      ["One page", "Everything on a single page."],
    ],
  },
  { label: "Name and contact details", ask: "What is it called, and how do people reach you?", own: "Name, phone, address. Only what you want shown." },
];

const LIMIT = 2000;

/** The request with the answers under it, as long as they fit in what the builder accepts. */
function withAnswers(request: string, answers: string[], asked: Question[]) {
  let full = request;
  answers.forEach((answer, i) => {
    const line = answer.trim() && `\n${asked[i].label}: ${answer.trim()}`;
    if (line && full.length + line.length <= LIMIT) full += line;
  });
  return full;
}

/** A few cards about the look, before a new website is built. Every one can be skipped. */
export function Questions({ request, look, added, busy, note, onBuild, onBack }: { request: string; look: boolean; added: React.ReactNode; busy: boolean; note: React.ReactNode; onBuild: (request: string) => void; onBack: () => void }) {
  // A screenshot to follow already answers how it should look.
  const [asked] = useState(() => (look ? QUESTIONS.slice(2) : QUESTIONS));
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string[]>(() => asked.map(() => ""));
  const [typed, setTyped] = useState<string[]>(() => asked.map(() => ""));
  const q = asked[at];
  const last = at === asked.length - 1;
  // Their own words count before the ticked choice.
  const answers = asked.map((_, i) => typed[i].trim() || picked[i]);

  const set = (list: string[], value: string) => list.map((v, i) => (i === at ? value : v));
  const next = () => (last ? onBuild(withAnswers(request, answers, asked)) : setAt(at + 1));

  return (
    <section className="ask">
      <div className="hills" aria-hidden="true" />
      <div className="askin">
        <p className="yours">{request}</p>
        {added}

        <form
          key={at}
          className="qcard"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) next();
          }}
        >
          <div className="qhead">
            <h1>{q.ask}</h1>
            <span>
              {at + 1} of {asked.length}
            </span>
          </div>

          <div className="qbody">
            {q.options?.map(([name, about], i) => (
              <label key={name} className="qopt">
                <input
                  type="radio"
                  name="answer"
                  checked={!typed[at].trim() && picked[at] === name}
                  onChange={() => {
                    setPicked(set(picked, name));
                    setTyped(set(typed, ""));
                  }}
                />
                <span>
                  <b>
                    {name}
                    {i === 0 && <em>We suggest</em>}
                  </b>
                  <small>{about}</small>
                </span>
              </label>
            ))}
            <input type="text" className="qown" maxLength={200} aria-label={q.own} placeholder={q.own} value={typed[at]} onChange={(e) => setTyped(set(typed, e.target.value))} />
          </div>

          {note}

          <div className="qfoot">
            <button type="button" className="quiet" onClick={() => (at ? setAt(at - 1) : onBack())}>
              Back
            </button>
            <button type="button" className="quiet push" disabled={busy} onClick={() => onBuild(withAnswers(request, answers, asked))}>
              Skip the rest
            </button>
            <button className="plain dark" disabled={busy}>
              {last ? (busy ? "Starting…" : "Build my website") : "Next"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
