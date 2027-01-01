"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { refreshSession, useSession, useSessionStatus, signOut } from "@/lib/session";
import { GoogleOneTap } from "@/components/auth/GoogleOneTap";
import { returnHref } from "@/lib/ai-host";
import { dropPending, readPending, savePending } from "@/lib/rezai-pending";
import { rez, RezError, shortTitle, type RezList, type RezOffer, type RezProfile, type RezProject } from "@/lib/rezai";
import { Emblem } from "./Emblem";
import { Front } from "./Front";
import { usePictures } from "./pictures";
import { planBody, planFirst } from "./plan";
import { confirmPayment, PayBox } from "./PayBox";
import { Questions } from "./Questions";
import { SignIn } from "./SignIn";
import { OpenSettings, Prefs, rememberTheme, useSavedTheme } from "./prefs";
import { Settings } from "./Settings";
import { Setup } from "./Setup";
import { useTabDot } from "./useTabDot";
import { Workspace } from "./Workspace";
import "./rezai.css";

type Problem = { message: string; code?: string } | null;

/** Rezlify AI: say what you want, sign in if you have not, then watch it being built and change it by asking. */
export function RezAi() {
  const status = useSessionStatus();
  const user = useSession();
  const [screen, setScreen] = useState<"loading" | "front" | "auth" | "setup" | "ask" | "work" | "settings">("loading");
  const [list, setList] = useState<RezList | null>(null);
  const [project, setProject] = useState<RezProject | null>(null);
  const [problem, setProblem] = useState<Problem>(null);
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  // What is typed on the front page. It survives signing in, and a trip to confirm an email.
  const [text, setText] = useState("");

  // Photos and screenshots added to what is typed.
  const pictures = usePictures();

  // Their setup choices. Null until known, and when the server has nowhere to keep them yet.
  const [profile, setProfile] = useState<RezProfile | null>(null);
  const fetched = useRef<Promise<RezProfile | null> | null>(null);

  // Set while the "get more builds" box is open.
  const [offer, setOffer] = useState<RezOffer | null>(null);

  const fail = useCallback((e: unknown) => {
    if (e instanceof RezError && e.offer) setOffer(e.offer);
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

  // Back from Paystack's own page, used when the pay window could not open here.
  useEffect(() => {
    if (status !== "authenticated") return;
    const reference = new URLSearchParams(window.location.search).get("aitopup");
    if (!reference || !/^AI-[A-Z0-9]{12}$/.test(reference)) return;
    window.history.replaceState(null, "", window.location.pathname);
    void confirmPayment(reference)
      .then((r) => {
        if (r.paid) void refreshList();
      })
      .catch(fail);
  }, [status, refreshList, fail]);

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
      fetched.current = null;
      /* eslint-disable react-hooks/set-state-in-effect */
      if (waiting) setText((now) => now || waiting);
      setProfile(null);
      setScreen((now) => (now === "auth" ? now : "front"));
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }
    let left = false;
    void refreshList();
    setScreen((now) => (now === "auth" ? "loading" : now));
    fetched.current ??= rez<RezProfile>("/profile").catch(() => null);
    void fetched.current.then((mine) => {
      if (left) return;
      setProfile(mine);
      // Asked for before signing in: carry on with it.
      if (waiting) setText(waiting);
      const wanted = new URLSearchParams(window.location.search).get("p");
      // A link to one website goes straight there; someone new is asked a few things first.
      if (wanted && !waiting && /^[0-9a-z]{26}$/i.test(wanted)) {
        rez<RezProject>(`/${wanted}`).then(open).catch(() => open(null));
      } else if (mine?.done === false) {
        setScreen("setup");
      } else if (new URLSearchParams(window.location.search).has("settings")) {
        setScreen("settings");
      } else {
        setScreen(waiting && verified ? "ask" : "front");
      }
    });
    return () => {
      left = true;
    };
  }, [status, verified, open, refreshList]);

  const keep = (mine: RezProfile) => {
    setProfile(mine);
    fetched.current = Promise.resolve(mine);
  };

  // Shown at once; saved behind.
  const change = (next: Partial<RezProfile>) => {
    if (!profile) return;
    keep({ ...profile, ...next });
    void rez("/profile", "PUT", next).catch(fail);
  };

  // Light unless they chose dark. Remembered here so that the next visit starts in it.
  const saved = useSavedTheme();
  const theme = status === "guest" ? "light" : (profile?.theme ?? saved);
  useEffect(() => {
    if (status === "guest") rememberTheme("light");
    else if (profile) rememberTheme(profile.theme);
  }, [status, profile]);

  const openSettings = () => {
    setProblem(null);
    setScreen("settings");
    window.history.replaceState(null, "", "?settings");
  };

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
    } else if (list && ((!planFirst() && list.left_today < 1 && !list.paid_left) || list.projects.some((p) => p.status === "working"))) {
      // It cannot start now: say why at once, before any questions.
      void send("", { request, ...pictures.body(), ...planBody() });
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
    if (!window.confirm(`Delete "${shortTitle(target.title)}" from Rezlify AI? A published website stays online.`)) return;
    try {
      await rez(`/${target.id}`, "DELETE");
      if (target.id === project?.id) open(null);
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
    <OpenSettings.Provider value={openSettings}>
    <Prefs.Provider value={profile && status === "authenticated" ? { profile, change } : null}>
      <div className={theme === "dark" ? "rzai dark" : "rzai"}>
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
            pictures={pictures}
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
          onMore={() => list?.offer && setOffer(list.offer)}
          onSwitch={async () => {
            // Google would otherwise sign the same person straight back in.
            (window.google?.accounts.id as { disableAutoSelect?: () => void } | undefined)?.disableAutoSelect?.();
            await signOut();
            pictures.clear();
            showAuth("signin");
          }}
            onOpen={open}
            onDelete={remove}
          />
        )}
        {screen === "front" && status === "guest" && <GoogleOneTap />}

        {screen === "auth" && status !== "authenticated" && <SignIn mode={mode} waiting={Boolean(text.trim())} onMode={setMode} onBack={() => setScreen("front")} />}

        {screen === "setup" && status === "authenticated" && profile && (
          <Setup
            start={{ theme: profile.theme, news: profile.news, role: profile.role, team: profile.team }}
            onTheme={(theme) => setProfile({ ...profile, theme })}
            onDone={(choices) => {
              keep({ ...choices, done: true });
              // If saving fails they are simply asked again another day.
              void rez("/profile", "PUT", choices).catch(() => {});
              setScreen(readPending() && verified ? "ask" : "front");
            }}
          />
        )}

        {screen === "settings" && status === "authenticated" && user && <Settings user={user} onBack={() => open(project)} />}

      {screen === "ask" && status === "authenticated" && (
          <Questions
            request={text.trim()}
            pictures={pictures}
            busy={sending || pictures.uploading}
            note={note}
            onBack={() => {
              dropPending();
              setProblem(null);
              setScreen("front");
            }}
            onBuild={async (request) => {
              if (await send("", { request, ...pictures.body(), ...planBody() })) {
                dropPending();
                setText("");
                pictures.clear();
                void refreshList();
              }
            }}
          />
        )}

        {screen === "work" && project && (
          <Workspace
            key={project.id}
            project={project}
            user={user}
            list={list}
            busy={sending}
            note={note}
            onChange={(request, added) => send(`/${project.id}/changes`, { request, ...added })}
            onBuildPlan={() => send(`/${project.id}/build`)}
            onUndo={() => send(`/${project.id}/undo`)}
            onStop={() => send(`/${project.id}/stop`)}
            onEdit={(edit) => send(`/${project.id}/edit`, edit)}
            onPublish={(name) => send(`/${project.id}/publish`, name ? { name } : {})}
            onNew={() => {
              void refreshList();
              open(null);
            }}
            onOpen={open}
            onDelete={remove}
            onMore={() => list?.offer && setOffer(list.offer)}
          />
        )}
        {offer && status === "authenticated" && (
        <PayBox
          offer={offer}
          onPaid={() => {
            setProblem(null);
            void refreshList();
          }}
          onClose={() => setOffer(null)}
        />
      )}
    </div>
    </Prefs.Provider>
    </OpenSettings.Provider>
  );
}
