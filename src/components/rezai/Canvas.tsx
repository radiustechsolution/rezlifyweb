"use client";

import { useEffect, useRef, useState } from "react";
import { pageName, rez } from "@/lib/rezai";
import { Icon } from "./Icon";

/** The tools that float under the preview. "text" changes words by hand; the other three ask the AI. */
export type Tool = "select" | "text" | "draw" | "comment";

const TOOLS: { id: Tool; icon: "select" | "type" | "pencil" | "comment"; label: string }[] = [
  { id: "select", icon: "select", label: "Select a part and say what to change" },
  { id: "text", icon: "type", label: "Edit words and pictures" },
  { id: "draw", icon: "pencil", label: "Draw on the page" },
  { id: "comment", icon: "comment", label: "Leave comments" },
];

export function Toolbar({ tool, notes, onTool }: { tool: Tool | null; notes: number; onTool: (tool: Tool | null) => void }) {
  return (
    <div className="toolbar" role="toolbar" aria-label="Tools">
      {TOOLS.map((t) => (
        <button key={t.id} type="button" aria-label={t.label} title={t.label} aria-pressed={tool === t.id} onClick={() => onTool(tool === t.id ? null : t.id)}>
          <Icon name={t.icon} />
          {t.id === "comment" && notes > 0 && <b>{notes}</b>}
        </button>
      ))}
    </div>
  );
}

export type Note = { page: string; what: string; text: string };

/** The longest request the API takes for a change. */
const MOST = 1000;

const onPage = (page: string) => `${pageName(page)} page`;

function message(notes: Note[]): string {
  return `Please make these changes:\n${notes.map((n, i) => `${i + 1}. ${onPage(n.page)}, ${n.what}: ${n.text}`).join("\n")}`;
}

/** What the page in the frame says was tapped or circled. */
function useFrameSays(frame: React.RefObject<HTMLIFrameElement | null>) {
  const [what, setWhat] = useState("");
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const d = e.data as { rz?: string; what?: unknown };
      if (d?.rz === "point" && typeof d.what === "string") setWhat(d.what.slice(0, 120));
      if (d?.rz === "area" && Array.isArray(d.what)) setWhat(d.what.filter((w) => typeof w === "string").join(", ").slice(0, 260));
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [frame]);
  return [what, setWhat] as const;
}

/** Lines drawn over the preview. When the finger lifts, the page is asked what lies inside them. */
function Sketch({ onArea }: { onArea: (box: { x: number; y: number; w: number; h: number } | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const edges = useRef<[number, number, number, number] | null>(null);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    // The panel opening below makes the preview shorter, so what was drawn is put back after each change of size.
    const size = () => {
      if (c.width === c.clientWidth && c.height === c.clientHeight) return;
      const kept = document.createElement("canvas");
      kept.width = c.width;
      kept.height = c.height;
      kept.getContext("2d")?.drawImage(c, 0, 0);
      c.width = c.clientWidth;
      c.height = c.clientHeight;
      if (edges.current) c.getContext("2d")?.drawImage(kept, 0, 0);
    };
    size();
    const watch = new ResizeObserver(size);
    watch.observe(c);
    return () => watch.disconnect();
  }, []);

  const at = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const grow = (x: number, y: number) => {
    const [a, b, c, d] = edges.current ?? [x, y, x, y];
    edges.current = [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)];
  };

  return (
    <canvas
      ref={canvas}
      className="sketch"
      aria-label="Draw around the part you want changed"
      onPointerDown={(e) => {
        const ink = canvas.current?.getContext("2d");
        if (!ink) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drawing.current = true;
        ink.strokeStyle = "#ff3b5c";
        ink.lineWidth = 3;
        ink.lineCap = "round";
        ink.lineJoin = "round";
        ink.beginPath();
        const [x, y] = at(e);
        ink.moveTo(x, y);
        grow(x, y);
      }}
      onPointerMove={(e) => {
        const ink = canvas.current?.getContext("2d");
        if (!drawing.current || !ink) return;
        const [x, y] = at(e);
        ink.lineTo(x, y);
        ink.stroke();
        grow(x, y);
      }}
      onPointerUp={() => {
        drawing.current = false;
        const [a, b, c, d] = edges.current ?? [0, 0, 0, 0];
        onArea(c - a > 4 || d - b > 4 ? { x: a, y: b, w: c - a, h: d - b } : null);
      }}
    />
  );
}

/** Under the preview for select, draw and comment: what was pointed at, and what to do with it. */
export function AskPanel(props: {
  tool: "select" | "draw" | "comment";
  page: string;
  frame: React.RefObject<HTMLIFrameElement | null>;
  /** The box the drawing goes in: it lies exactly over the preview. */
  sketch: (canvas: React.ReactNode) => React.ReactNode;
  busy: boolean;
  notes: Note[];
  onNotes: (notes: Note[]) => void;
  /** Sends it to the builder. */
  onSend: (request: string) => Promise<boolean>;
  onDone: () => void;
}) {
  const { tool } = props;
  const [what, setWhat] = useFrameSays(props.frame);
  const [words, setWords] = useState("");
  // A new sheet to draw on, once the last drawing is done with.
  const [sheet, setSheet] = useState(0);

  const clear = () => {
    setWhat("");
    setWords("");
    setSheet((n) => n + 1);
    props.frame.current?.contentWindow?.postMessage({ rz: "clear" }, "*");
  };

  const text = words.replace(/\s+/g, " ").trim();
  const next: Note = { page: props.page, what, text };
  const full = tool === "comment" && message([...props.notes, next]).length > MOST;
  const request =
    tool === "select"
      ? `On the ${onPage(props.page)}, change the ${what}: ${text}`
      : tool === "draw"
        ? `On the ${onPage(props.page)}, in the part I circled (${what}): ${text}`
        : message(props.notes);
  const hint = tool === "draw" ? "Draw around the part you want changed." : tool === "select" ? "Tap any part of the page, then say what to change." : "Tap a part of the page to comment on it. Send them all together as one build.";

  return (
    <>
      {tool === "draw" && props.sketch(<Sketch key={sheet} onArea={(box) => box && props.frame.current?.contentWindow?.postMessage({ rz: "area", box }, "*")} />)}
      <form
        className="edit-panel"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!what || !text) return;
          if (tool === "comment") {
            if (!full) {
              props.onNotes([...props.notes, next]);
              clear();
            }
            return;
          }
          if (await props.onSend(request.slice(0, MOST))) clear();
        }}
      >
        {tool === "comment" && props.notes.length > 0 && (
          <ol className="notes">
            {props.notes.map((n, i) => (
              <li key={i}>
                <span>
                  <small>
                    {pageName(n.page)} · {n.what}
                  </small>
                  {n.text}
                </span>
                <button type="button" aria-label={`Remove comment ${i + 1}`} onClick={() => props.onNotes(props.notes.filter((_, j) => j !== i))}>
                  <Icon name="bin" />
                </button>
              </li>
            ))}
          </ol>
        )}
        {what ? (
          <>
            <label htmlFor="rzai-ask">
              <b>{what}</b>
            </label>
            <textarea id="rzai-ask" autoFocus rows={2} maxLength={tool === "comment" ? 200 : 600} placeholder={tool === "comment" ? "Your comment" : "What should change?"} value={words} onChange={(e) => setWords(e.target.value)} />
            {full && (
              <span className="problem" role="alert">
                That is as much as one build can take. Send these first.
              </span>
            )}
          </>
        ) : (
          <span role="status">{hint}</span>
        )}
        <div className="row">
          <button type="button" className="ws-pill" onClick={what ? clear : props.onDone}>
            {what ? "Cancel" : "Done"}
          </button>
          {what && (
            <button className="ws-pill dark" disabled={props.busy || !text || full}>
              {tool === "comment" ? "Add comment" : "Send"}
            </button>
          )}
          {tool === "comment" && !what && props.notes.length > 0 && (
            <button
              type="button"
              className="ws-pill dark"
              disabled={props.busy}
              onClick={async () => {
                if (await props.onSend(message(props.notes))) props.onNotes([]);
              }}
            >
              Send {props.notes.length} {props.notes.length === 1 ? "comment" : "comments"}
            </button>
          )}
        </div>
      </form>
    </>
  );
}

type File = { path: string; text: string };

/** The website's own files, to read or copy. */
export function Code({ project, version }: { project: string; version: number }) {
  const [files, setFiles] = useState<File[] | null>(null);
  const [path, setPath] = useState("");
  const [problem, setProblem] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let on = true;
    rez<File[]>(`/${project}/code`).then(
      (got) => on && setFiles(got),
      (e: Error) => on && setProblem(e.message),
    );
    return () => {
      on = false;
    };
  }, [project, version]);

  const file = files?.find((f) => f.path === path) ?? files?.[0];
  if (!file) return <div className="sheet-view"><p className={problem ? "problem" : ""}>{problem || (files ? "There are no files yet." : "Loading…")}</p></div>;

  return (
    <div className="sheet-view code">
      <nav aria-label="Files">
        {files!.map((f) => (
          <button key={f.path} type="button" aria-current={f.path === file.path ? "true" : undefined} onClick={() => { setPath(f.path); setCopied(false); }}>
            {f.path}
          </button>
        ))}
      </nav>
      <div>
        <header>
          <b>{file.path}</b>
          <button
            type="button"
            className="ws-pill"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(file.text);
                setCopied(true);
              } catch {
                // It can still be selected and copied by hand.
              }
            }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </header>
        <pre tabIndex={0}>{file.text}</pre>
      </div>
    </div>
  );
}
