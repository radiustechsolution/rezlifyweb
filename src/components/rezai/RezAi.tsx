"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { refreshSession, useSession, useSessionStatus } from "@/lib/session";
import { GoogleOneTap } from "@/components/auth/GoogleOneTap";
import { mainHref, returnHref } from "@/lib/ai-host";
import { dropPending, readPending, savePending } from "@/lib/rezai-pending";
import { rez, RezError, type RezList, type RezProject } from "@/lib/rezai";
import { Emblem } from "./Emblem";
import { Composer } from "./Composer";
import { Front } from "./Front";
import { Questions } from "./Questions";
import { SignIn } from "./SignIn";
import { LiveSteps, useReadyNotice, Worked } from "./Steps";
import { useTabDot } from "./useTabDot";
import "./rezai.css";

type Problem = { message: string; code?: string } | null;

/** Rezlify AI: say what you want, sign in if you have not, then watch it being built and change it by asking. */
export function RezAi() {
  const status = useSessionStatus();
  const user = useSession();
  const [screen, setScreen] = useState<"loading" | "front" | "auth" | "ask" | "work">("loading");
  const [list, setList] = useState<RezList | null>(null);
  const [project, setProject] = useState<RezProject | null>(null);
  const [problem, setProblem] = useState<Problem>(null);
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  // What is typed on the front page. It survives signing in, and a trip to confirm an email.
  const [text, setText] = useState("");

  const fail = useCallback((e: unknown) => {
    // Signed out somewhere else: find that out, and the page shows sign-in.
    if (e instanceof RezError && e.status === 401) void refreshSession();
    setProblem(e instanceof RezError ? { message: e.message, code: e.code } : { message: "Something went wrong. Please try again." });
  }, []);

  const open = useCallback((next: RezProject | null) => {
    setProject(next);
    setProblem(null);
    setScreen(next ? "work" : "front");
    // Reloading the page comes back to the same website.
    window.history.replaceState(null, "", next ? `?p=${next.id}` : window.location.pathname);
  }, []);

  const refreshList = useCallback(() => rez<RezList>().then(setList).catch(fail), [fail]);

  const showAuth = useCallback((next: "signin" | "signup") => {
    setMode(next);
    setProblem(null);
    setScreen("auth");
  }, []);

  const send = useCallback(
    async (path: string, body?: unknown) => {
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
    },
    [open, fail],
  );

  // Where to start, once we know who this is.
  const verified = user?.emailVerified !== false;
  useEffect(() => {
    if (status === "loading") return;
    const waiting = readPending();
    if (status === "guest") {
      /* eslint-disable react-hooks/set-state-in-effect */
      if (waiting) setText((now) => now || waiting);
      setScreen((now) => (now === "auth" ? now : "front"));
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }
    void refreshList();
    // Asked for before signing in: carry on with it.
    if (waiting) {
      setText(waiting);
      setScreen(verified ? "ask" : "front");
      return;
    }
    const wanted = new URLSearchParams(window.location.search).get("p");
    if (wanted && /^[0-9a-z]{26}$/i.test(wanted)) {
      rez<RezProject>(`/${wanted}`).then(open).catch(() => open(null));
    } else {
      setScreen("front");
    }
  }, [status, verified, open, refreshList]);

  const ask = async () => {
    const request = text.trim();
    if (request.length < 8) {
      setProblem({ message: "Tell us a little more about the website you want." });
      return;
    }
    if (status !== "authenticated") {
      savePending(request);
      showAuth("signup");
    } else if (!verified) {
      savePending(request);
      window.location.assign(returnHref("/verify-email"));
    } else if (list && (list.left_today < 1 || list.projects.some((p) => p.status === "working"))) {
      // It cannot start now: say why at once, before any questions.
      void send("", { request });
    } else {
      savePending(request);
      setProblem(null);
      setScreen("ask");
    }
  };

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

      {screen === "front" && (
        <Front
          user={status === "authenticated" ? user : null}
          list={list}
          text={text}
          onText={(v) => {
            setText(v);
            setProblem(null);
            if (!v) dropPending();
          }}
          busy={sending}
          note={
            note ||
            (user && !verified && (
              <p className="problem">
                <a href={returnHref("/verify-email")}>Confirm your email</a> to start building.
              </p>
            ))
          }
          onSend={ask}
          onAuth={showAuth}
          onOpen={open}
          onDelete={remove}
        />
      )}
      {screen === "front" && status === "guest" && <GoogleOneTap />}

      {screen === "auth" && status !== "authenticated" && <SignIn mode={mode} waiting={Boolean(text.trim())} onMode={setMode} onBack={() => setScreen("front")} />}

      {screen === "ask" && status === "authenticated" && (
        <Questions
          request={text.trim()}
          busy={sending}
          note={note}
          onBack={() => {
            dropPending();
            setProblem(null);
            setScreen("front");
          }}
          onBuild={async (request) => {
            if (await send("", { request })) {
              dropPending();
              setText("");
              void refreshList();
            }
          }}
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

  useReadyNotice(project);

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

      <div className={project.preview_url ? "body" : "body first"}>
        <aside ref={chat} aria-live="polite">
          {project.messages.map((m, i) => (
            <Fragment key={i}>
              {/* What was done sits just above the words that say it is done. */}
              {project.status === "ready" && i === project.messages.length - 1 && m.from === "ai" && <Worked project={project} />}
              <div className={m.from === "you" ? "msg me" : "msg"}>{m.text}</div>
            </Fragment>
          ))}
          {project.status === "failed" && project.error && project.messages.at(-1)?.text !== project.error && <div className="msg">{project.error}</div>}
          {working && <LiveSteps project={project} />}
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
            placeholder={working ? "One moment, still building" : project.version ? "Ask for a change" : "Describe your website"}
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
