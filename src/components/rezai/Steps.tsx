"use client";

import { useEffect, useRef, useState } from "react";
import { stepName, type RezProject } from "@/lib/rezai";

/** "Writing the services page" becomes "the services page". */
const what = (file: string) => stepName(file).replace(/^Writing /, "").replace(/^Styling it$/, "the styling").replace(/^Adding the finishing touches$/, "the finishing touches");

function Did({ title, detail }: { title: string; detail: string }) {
  return (
    <details className="did">
      <summary>{title}</summary>
      <p>{detail}</p>
    </details>
  );
}

/** What is happening while a website is being built: finished steps, then the one going on. Every step comes from the server. */
export function LiveSteps({ project }: { project: RezProject }) {
  const first = project.version === 0;
  if (project.step === "plan") {
    return (
      <>
        <div className="now" role="status">
          <i aria-hidden="true" />
          <span>Writing the plan…</span>
        </div>
        <p className="wait">This takes a moment. Nothing is built until you say so.</p>
      </>
    );
  }
  const verb = first ? "Wrote" : "Updated";
  const current = project.pages.find((p) => !p.done);
  const now =
    project.step === "photos"
      ? "Adding photos"
      : current
        ? `${first ? "Writing" : "Updating"} ${what(current.file)}`
        : project.pages.length
          ? "Finishing up"
          : first
            ? "Working out the design"
            : "Reading your change";

  return (
    <>
      {project.pages.length > 0 && <Did title={first ? "Worked out the design" : "Worked out the change"} detail={first ? "Read your request and decided what the website needs." : "Read your request and found the parts to change."} />}
      {project.pages
        .filter((p) => p.done)
        .map((p) => (
          <Did key={p.file} title={`${verb} ${what(p.file)}`} detail={p.file} />
        ))}
      <div className="now" role="status">
        <i aria-hidden="true" />
        <span>{now}…</span>
      </div>
      <p className="wait">This usually takes a few minutes. You can leave this page and come back.</p>
    </>
  );
}

/** After a build: one line that opens to show what was written. */
export function Worked({ project }: { project: RezProject }) {
  if (project.pages.length === 0) return null;
  return (
    <details className="did">
      <summary>
        {project.version > 1 ? "What I changed" : "What I did"} ({project.pages.length} {project.pages.length === 1 ? "file" : "files"})
      </summary>
      <ul>
        {project.pages.map((p) => (
          <li key={p.file}>
            {what(p.file).replace(/^the /, "").replace(/^./, (c) => c.toUpperCase())} <span>{p.file}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

const KEY = "rzai_tell_me";

// Android's browsers only allow notifications through a background worker, which this page does not have.
const canNotify = () => typeof window !== "undefined" && "Notification" in window && !/Android/i.test(navigator.userAgent);

/** A card above the box while a website is being built, offering to send word when it is ready. */
export function NotifyCard() {
  const [state, setState] = useState<"ask" | "on" | "no">(() => {
    if (!canNotify() || Notification.permission === "denied") return "no";
    return Notification.permission === "granted" && sessionStorage.getItem(KEY) ? "on" : "ask";
  });
  const [later, setLater] = useState(false);
  if (state === "no" || later) return null;
  if (state === "on") return <p className="wait">We will tell you when it is ready, as long as this tab stays open.</p>;
  return (
    <div className="notify">
      <b>Hear from us when it is ready</b>
      <span>We send a notification while this tab stays open.</span>
      <div>
        <button
          type="button"
          className="ws-pill dark"
          onClick={async () => {
            const answer = await Notification.requestPermission();
            if (answer !== "granted") return setState("no");
            sessionStorage.setItem(KEY, "1");
            setState("on");
          }}
        >
          Turn on notifications
        </button>
        <button type="button" className="ws-pill" onClick={() => setLater(true)}>
          Not now
        </button>
      </div>
    </div>
  );
}

/** Sends the notification asked for, if the person has gone to another tab. */
export function useReadyNotice(project: RezProject) {
  const was = useRef(project.status);
  useEffect(() => {
    const before = was.current;
    was.current = project.status;
    if (before !== "working" || project.status === "working") return;
    try {
      if (!sessionStorage.getItem(KEY)) return;
      sessionStorage.removeItem(KEY);
      if (document.hidden && canNotify() && Notification.permission === "granted") {
        const notice = new Notification(project.status !== "ready" ? "Your website could not be built" : project.plan_open ? "Your plan is ready" : "Your website is ready", { body: project.title, icon: "/rezai-mark.svg" });
        notice.onclick = () => window.focus();
      }
    } catch {
      // A browser that will not show it: the page itself still says so.
    }
  }, [project.status, project.title, project.plan_open]);
}
