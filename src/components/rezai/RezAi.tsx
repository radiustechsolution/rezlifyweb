"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession, useSessionStatus } from "@/lib/session";
import { mainHref, returnHref } from "@/lib/ai-host";
import { rez, RezError, stepName, type RezList, type RezProject } from "@/lib/rezai";
import { Emblem } from "./Emblem";
import { Illustration, KINDS } from "./kinds";
import { useTabDot } from "./useTabDot";
import "./rezai.css";

const SEEN = "rzai_welcomed";

type Problem = { message: string; code?: string } | null;

/** Rezlify AI: welcome, say what you are building, then watch it being built and change it by asking. */
export function RezAi() {
  const status = useSessionStatus();
  const user = useSession();
  const [screen, setScreen] = useState<"loading" | "welcome" | "choose" | "work">("loading");
  const [list, setList] = useState<RezList | null>(null);
  const [project, setProject] = useState<RezProject | null>(null);
  const [problem, setProblem] = useState<Problem>(null);
  const [sending, setSending] = useState(false);

  const fail = useCallback((e: unknown) => {
    if (e instanceof RezError && e.status === 401) {
      window.location.assign(returnHref("/login"));
      return;
    }
    setProblem(e instanceof RezError ? { message: e.message, code: e.code } : { message: "Something went wrong. Please try again." });
  }, []);

  const open = useCallback((next: RezProject | null) => {
    setProject(next);
    setProblem(null);
    setScreen(next ? "work" : "choose");
    // Reloading the page comes back to the same website.
    window.history.replaceState(null, "", next ? `?p=${next.id}` : window.location.pathname);
  }, []);

  const refreshList = useCallback(() => rez<RezList>().then(setList).catch(fail), [fail]);

  // Where to start, once we know who this is.
  useEffect(() => {
    if (status === "loading") return;
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN) === "1";
    } catch {}
    if (status === "guest") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setScreen("welcome");
      return;
    }
    void refreshList();
    const wanted = new URLSearchParams(window.location.search).get("p");
    if (wanted && /^[0-9a-z]{26}$/i.test(wanted)) {
      rez<RezProject>(`/${wanted}`).then(open).catch(() => open(null));
    } else {
      setScreen(seen ? "choose" : "welcome");
    }
  }, [status, open, refreshList]);

  // While a website is being built, ask how far it has got.
  const working = project?.status === "working";
  const id = project?.id;
  useTabDot(working);
  useEffect(() => {
    if (!working || !id) return;
    let stopped = false;
    let timer = 0;
    const ask = async () => {
      try {
        const next = await rez<RezProject>(`/${id}`);
        if (stopped) return;
        setProject(next);
        if (next.status !== "working") void refreshList();
      } catch {
        // A dropped connection: keep asking.
      }
      if (!stopped) timer = window.setTimeout(ask, 2500);
    };
    timer = window.setTimeout(ask, 1500);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [working, id, refreshList]);

  const start = () => {
    try {
      localStorage.setItem(SEEN, "1");
    } catch {}
    if (status !== "authenticated") window.location.assign(returnHref("/login"));
    else setScreen("choose");
  };

  const send = async (path: string, body?: unknown) => {
    setSending(true);
    setProblem(null);
    try {
      const next = await rez<RezProject>(path, "POST", body);
      open(next);
      return true;
    } catch (e) {
      fail(e);
      return false;
    } finally {
      setSending(false);
    }
  };

  const remove = async (target: RezProject) => {
    if (!window.confirm(`Delete "${target.title}" from Rezlify AI? A published website stays online.`)) return;
    try {
      await rez(`/${target.id}`, "DELETE");
      await refreshList();
    } catch (e) {
      fail(e);
    }
  };

  const note = problem && (
    <p className="problem" role="alert">
      {problem.message} {problem.code === "email_unverified" && <a href={returnHref("/verify-email")}>Confirm your email</a>}
    </p>
  );

  return (
    <div className="rzai">
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <linearGradient id="rzai-ill" gradientUnits="userSpaceOnUse" x1="60" y1="30" x2="260" y2="175">
            <stop offset="0" stopColor="#3b9bf0" />
            <stop offset=".35" stopColor="#19c3c9" />
            <stop offset=".65" stopColor="#1dcf9f" />
            <stop offset="1" stopColor="#9be15d" />
          </linearGradient>
        </defs>
      </svg>

      {screen === "loading" && (
        <div className="middle">
          <Emblem size={120} />
        </div>
      )}

      {screen === "welcome" && <Welcome onStart={start} />}

      {screen === "choose" && (
        <Choose
          list={list}
          busy={sending}
          note={note}
          onSend={(request) => send("", { request })}
          onOpen={open}
          onDelete={remove}
          onBack={() => setScreen("welcome")}
        />
      )}

      {screen === "work" && project && (
        <Workspace
          key={project.id}
          project={project}
          domain={list?.domain ?? "sites.rezlify.com"}
          verified={user?.emailVerified !== false}
          busy={sending}
          note={note}
          onChange={(request) => send(`/${project.id}/changes`, { request })}
          onUndo={() => send(`/${project.id}/undo`)}
          onPublish={(name) => send(`/${project.id}/publish`, name ? { name } : {})}
          onNew={() => {
            void refreshList();
            open(null);
          }}
        />
      )}
    </div>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <section className="screen">
      <div className="split">
        <div className="words">
          <h1 className="r">
            Welcome to <span className="grad">Rezlify AI</span>
          </h1>
          <p className="r sub" style={{ animationDelay: ".1s" }}>
            Say what you need. Get a real website.
          </p>
          {[
            ["Just describe it", "One sentence is enough to start. Change anything by asking."],
            ["Whole websites, not one page", "Home, services, gallery, contact, all matching."],
            ["Live when you say so", "Publish to your own address when you are happy."],
          ].map(([title, text], i) => (
            <div className="r point" key={title} style={{ animationDelay: `${0.2 + i * 0.15}s` }}>
              <b>{title}</b>
              <span>{text}</span>
            </div>
          ))}
          <div className="r" style={{ animationDelay: ".65s" }}>
            <button className="pill wide" onClick={onStart}>
              Get started
            </button>
            <p className="terms">
              By continuing you accept Rezlify&apos;s <a href="https://rezlify.com/terms">Terms</a> and <a href="https://rezlify.com/privacy">Privacy Policy</a>.
            </p>
          </div>
        </div>
        <div className="hero">
          <Emblem size={230} opening />
        </div>
      </div>
    </section>
  );
}

function Composer({ value, onValue, onSubmit, disabled, placeholder }: { value: string; onValue: (v: string) => void; onSubmit: () => void; disabled: boolean; placeholder: string }) {
  const box = useRef<HTMLTextAreaElement>(null);
  // Grow with what is typed, up to a few lines.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [value]);

  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled && value.trim()) onSubmit();
      }}
    >
      <textarea
        ref={box}
        rows={2}
        maxLength={2000}
        aria-label="Your request"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <button className="send" aria-label="Send" disabled={disabled}>
        &#8593;
      </button>
    </form>
  );
}

function Choose(props: {
  list: RezList | null;
  busy: boolean;
  note: React.ReactNode;
  onSend: (request: string) => void;
  onOpen: (p: RezProject) => void;
  onDelete: (p: RezProject) => void;
  onBack: () => void;
}) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState(-1);
  const [mine, setMine] = useState(false);
  const projects = props.list?.projects ?? [];

  return (
    <section className="screen column">
      <div className="bar">
        <button className="quiet" onClick={props.onBack}>
          Back
        </button>
        {projects.length > 0 && (
          <button className="quiet" aria-expanded={mine} onClick={() => setMine(!mine)}>
            My websites ({projects.length})
          </button>
        )}
      </div>

      <div className="pick">
        {mine ? (
          <ul className="mine">
            {projects.map((p) => (
              <li key={p.id}>
                <button className="open" onClick={() => props.onOpen(p)}>
                  <b>{p.title}</b>
                  <span>{p.status === "working" ? "Being built" : p.site ? p.site.url.replace("https://", "") : "Not published"}</span>
                </button>
                <button className="quiet" onClick={() => props.onDelete(p)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/rezai-mark.svg" alt="" width={34} height={34} />
            <h1>What are you building?</h1>
            <div className="kinds">
              {KINDS.map((k, i) => (
                <button
                  key={k.name}
                  type="button"
                  className="opt"
                  aria-pressed={picked === i}
                  onClick={() => {
                    setPicked(i);
                    setText(k.ask);
                  }}
                >
                  <span className="pic">
                    <Illustration art={k.art} />
                  </span>
                  <b>{k.name}</b>
                  <span className="what">{k.what}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="foot">
        {props.note}
        <Composer value={text} onValue={setText} disabled={props.busy} placeholder="Describe your website" onSubmit={() => props.onSend(text.trim())} />
        {props.list && <p className="left">{props.list.left_today} free builds left today</p>}
      </div>
    </section>
  );
}

function Workspace(props: {
  project: RezProject;
  domain: string;
  verified: boolean;
  busy: boolean;
  note: React.ReactNode;
  onChange: (request: string) => Promise<boolean>;
  onUndo: () => void;
  onPublish: (name?: string) => Promise<boolean>;
  onNew: () => void;
}) {
  const { project } = props;
  const working = project.status === "working";
  const [text, setText] = useState("");
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const chat = useRef<HTMLElement>(null);

  useEffect(() => {
    chat.current?.scrollTo({ top: chat.current.scrollHeight });
  }, [project.messages.length, project.pages.length, project.step]);

  const site = project.site;
  const publishLabel = !site ? "Publish" : project.unpublished_changes || site.status === "taken_down" ? "Update live site" : "Published";

  return (
    <section className="screen column">
      <header>
        <button className="brand" onClick={props.onNew} title="Start another website">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rezai-mark.svg" alt="" width={30} height={30} />
          <span>Rezlify AI</span>
        </button>
        <div className="title">
          {site && site.status === "live" ? (
            <a href={site.url} target="_blank" rel="noreferrer">
              {site.url.replace("https://", "")}
            </a>
          ) : (
            project.title
          )}
        </div>
        <div className="actions">
          {project.can_undo && (
            <button onClick={props.onUndo} disabled={working || props.busy}>
              Undo
            </button>
          )}
          <button
            className={publishLabel !== "Published" && project.version > 0 && !working ? "primary" : "primary off"}
            disabled={working || props.busy || project.version < 1 || publishLabel === "Published"}
            onClick={() => (site ? void props.onPublish() : setNaming(true))}
          >
            {publishLabel}
          </button>
        </div>
      </header>

      <div className="body">
        <aside ref={chat} aria-live="polite">
          {project.messages.map((m, i) => (
            <div key={i} className={m.from === "you" ? "msg me" : "msg"}>
              {m.text}
            </div>
          ))}
          {project.status === "failed" && project.error && project.messages.at(-1)?.text !== project.error && <div className="msg">{project.error}</div>}
          {working && (
            <>
              <div className={project.pages.length ? "step ok" : "step"}>
                <i />
                Choosing the design
              </div>
              {project.pages.map((p) => (
                <div key={p.file} className={p.done ? "step ok" : "step"}>
                  <i />
                  {stepName(p.file)}
                </div>
              ))}
              {project.step === "photos" && (
                <div className="step">
                  <i />
                  Adding photos
                </div>
              )}
              <p className="wait">This takes about three minutes. You can leave this page and come back.</p>
            </>
          )}
        </aside>

        <main>
          <div className="frame">
            <div className="win">
              {project.preview_url ? (
                <iframe
                  key={project.version}
                  title="Your website"
                  src={`${project.preview_url}?v=${project.version}`}
                  sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
                />
              ) : (
                <div className="waiting">
                  <Emblem size={76} />
                  <span>{working ? "Building your website" : "Nothing built yet. Send your request again below."}</span>
                </div>
              )}
            </div>
          </div>
          {project.preview_url && (
            <a className="full" href={project.preview_url} target="_blank" rel="noreferrer">
              Open the preview full screen
            </a>
          )}
          {props.note}
          <Composer
            value={text}
            onValue={setText}
            disabled={working || props.busy}
            placeholder={project.version ? "Ask for a change" : "Describe your website"}
            onSubmit={async () => {
              if (await props.onChange(text.trim())) setText("");
            }}
          />
        </main>
      </div>

      {naming && (
        <div className="veil" role="dialog" aria-modal="true" aria-label="Publish your website">
          <form
            className="dialog"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await props.onPublish(name.trim())) setNaming(false);
            }}
          >
            <h2>Publish your website</h2>
            <label htmlFor="rzai-name">Choose its address</label>
            <div className="address">
              <input id="rzai-name" autoFocus required minLength={3} maxLength={30} value={name} onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
              <span>.{props.domain}</span>
            </div>
            <p>Anyone with the link can see it. Check that the gaps in [brackets] are filled first.</p>
            {!props.verified && <a href={returnHref("/verify-email")}>Confirm your email before publishing</a>}
            {props.note}
            <div className="actions">
              <button type="button" onClick={() => setNaming(false)}>
                Cancel
              </button>
              <button className="primary" disabled={props.busy || name.length < 3}>
                Publish
              </button>
            </div>
          </form>
        </div>
      )}
      <a className="sr" href={mainHref("/")}>
        Rezlify home
      </a>
    </section>
  );
}
