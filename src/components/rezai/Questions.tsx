"use client";

import { useEffect, useRef, useState } from "react";
import { Composer } from "./Composer";
import { Tools } from "./Tools";
import { usePlanFirst } from "./plan";
import { Tray, type Pictures } from "./pictures";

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
function withAnswers(request: string, answers: string[], asked: Question[], extra: string[]) {
  let full = request;
  const lines = [...extra.map((text) => `Also: ${text}`), ...answers.map((answer, i) => answer.trim() && `${asked[i].label}: ${answer.trim()}`)];
  for (const line of lines) {
    if (line && full.length + line.length + 1 <= LIMIT) full += `\n${line}`;
  }
  return full;
}

/** A sent request, taken apart again: what they wrote, and the questions they answered. */
export function splitAnswers(sent: string) {
  const answered: { ask: string; answer: string }[] = [];
  const said: string[] = [];
  for (const line of sent.split("\n")) {
    const q = QUESTIONS.find((item) => line.startsWith(`${item.label}: `));
    if (q) answered.push({ ask: q.ask, answer: line.slice(q.label.length + 2) });
    else said.push(line);
  }
  return { said: said.join("\n"), answered };
}

/** One answered question, kept in the chat. */
export function Answered({ ask, answer }: { ask: string; answer: string }) {
  return (
    <div className="answered">
      <small>{ask}</small>
      <span>{answer}</span>
    </div>
  );
}

/** A few questions in the chat, before a new website is built. Every one can be skipped. */
export function Questions({
  request,
  pictures,
  busy,
  note,
  onBuild,
  onBack,
}: {
  request: string;
  pictures: Pictures;
  busy: boolean;
  note: React.ReactNode;
  onBuild: (request: string) => void;
  onBack: () => void;
}) {
  // A screenshot to follow already answers how it should look.
  const [asked] = useState(() => (pictures.hasLook ? QUESTIONS.slice(2) : QUESTIONS));
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string[]>(() => asked.map(() => ""));
  const [typed, setTyped] = useState<string[]>(() => asked.map(() => ""));
  // Anything else they say in the box while answering.
  const [text, setText] = useState("");
  const [extra, setExtra] = useState<string[]>([]);
  const log = useRef<HTMLDivElement>(null);
  const plan = usePlanFirst();
  const q = asked[at];
  const last = at === asked.length - 1;
  // Their own words count before the ticked choice.
  const answers = asked.map((_, i) => typed[i].trim() || picked[i]);

  useEffect(() => {
    const box = log.current;
    const card = box?.querySelector(".qcard");
    if (!box || !card) return;
    // The end of the chat, unless the card is taller than the screen: then its question comes first.
    const under = card.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    box.scrollTo({ top: card.clientHeight > box.clientHeight ? under - 8 : box.scrollHeight });
  }, [at, extra.length]);

  const set = (list: string[], value: string) => list.map((v, i) => (i === at ? value : v));
  const build = () => onBuild(withAnswers(request, answers, asked, extra));
  const next = () => (last ? build() : setAt(at + 1));

  return (
    <section className="ws first ask">
      <div className="ws-bar">
        <span className="brandname">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rezai-mark.svg" alt="" width={28} height={28} />
          New website
        </span>
      </div>
      <div className="ws-body">
        <div className="ws-chat">
          <div className="ws-log" ref={log}>
            <div className="msg me">{request}</div>
            <Tray pictures={pictures} />
            {asked.slice(0, at).map((item, i) => answers[i] && <Answered key={item.label} ask={item.ask} answer={answers[i]} />)}
            {extra.map((line, i) => (
              <div key={i} className="msg me">
                {line}
              </div>
            ))}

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
                <button type="button" className="quiet push" disabled={busy} onClick={build}>
                  Skip the rest
                </button>
                <button className="plain dark" disabled={busy}>
                  {last ? (busy ? "Starting…" : plan ? "Show me the plan" : "Build my website") : "Next"}
                </button>
              </div>
            </form>
          </div>
          <div className="ws-dock">
            <Composer
              value={text}
              onValue={setText}
              disabled={busy || !text.trim()}
              placeholder="Anything else we should know?"
              onSubmit={() => {
                setExtra([...extra, text.trim()]);
                setText("");
              }}
              tools={<Tools guest={false} text={text} pictures={pictures} onText={setText} onSignIn={() => {}} />}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
