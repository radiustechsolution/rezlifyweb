"use client";

import { useEffect, useRef, useState } from "react";
import { rezPicture, RezError } from "@/lib/rezai";
import { Icon } from "./Icon";
import { shrink } from "./pictures";

/** What was tapped on the preview, as the page inside the frame reports it. */
export type Picked = { kind: "text" | "image"; index: number; was: string };

export type Edit = { page: string; kind: "text" | "image"; index: number; was: string; text?: string; photo?: string; everywhere?: boolean };

/** Listens to the preview while editing. The frame has no address of its own, so the sender is what is checked. */
export function usePicked(frame: React.RefObject<HTMLIFrameElement | null>, on: boolean) {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [missed, setMissed] = useState(false);

  useEffect(() => {
    if (!on) return;
    const hear = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const d = e.data as { rz?: string; kind?: unknown; index?: unknown; was?: unknown };
      if (d?.rz === "miss") {
        setPicked(null);
        setMissed(true);
      } else if (d?.rz === "pick" && (d.kind === "text" || d.kind === "image") && typeof d.index === "number" && typeof d.was === "string") {
        setMissed(false);
        setPicked({ kind: d.kind, index: d.index, was: d.was });
      }
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [frame, on]);

  return {
    picked,
    missed,
    reset: () => {
      setPicked(null);
      setMissed(false);
    },
  };
}

/** Sits under the preview: what to do, then the words or the picture that was tapped. */
export function EditPanel(props: {
  page: string;
  pages: number;
  picked: Picked | null;
  missed: boolean;
  busy: boolean;
  /** Saves, then shows it in the preview. */
  onSave: (edit: Edit, shown: string) => Promise<boolean>;
  onCancel: () => void;
  onDone: () => void;
}) {
  const { picked } = props;
  const [words, setWords] = useState("");
  const [everywhere, setEverywhere] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setWords(picked?.kind === "text" ? picked.was : "");
    setEverywhere(false);
    setProblem("");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [picked]);

  const everyPage = props.pages > 1 && (
    <label className="every">
      <input type="checkbox" checked={everywhere} onChange={(e) => setEverywhere(e.target.checked)} />
      Change it on the other pages too
    </label>
  );

  if (!picked) {
    return (
      <div className="edit-panel hint">
        <span role="status">{props.missed ? "That part can't be changed by hand. Ask for it in the chat." : "Tap any word or picture to change it. This uses no credits."}</span>
        <button type="button" className="ws-pill" onClick={props.onDone}>
          Done
        </button>
      </div>
    );
  }

  const base = { page: props.page, kind: picked.kind, index: picked.index, was: picked.was, everywhere };

  if (picked.kind === "image") {
    return (
      <div className="edit-panel">
        <b>Change this picture</b>
        {everyPage}
        {problem && (
          <span className="problem" role="alert">
            {problem}
          </span>
        )}
        <input
          ref={file}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp"
          aria-label="Choose the new picture"
          onChange={async (e) => {
            const chosen = e.target.files?.[0];
            e.target.value = "";
            if (!chosen) return;
            setSending(true);
            setProblem("");
            try {
              const photo = await rezPicture(await shrink(chosen, "photo"));
              // The name it will have on the website.
              const name = `images/own-${photo.slice(-10)}.${chosen.type === "image/png" ? "png" : "jpg"}`;
              await props.onSave({ ...base, photo }, name);
            } catch (error) {
              setProblem(error instanceof RezError ? error.message : "We could not read that picture. Use a JPG, PNG or WebP.");
            }
            setSending(false);
          }}
        />
        <div className="row">
          <button type="button" className="ws-pill" onClick={props.onCancel}>
            Cancel
          </button>
          <button type="button" className="ws-pill dark" disabled={sending || props.busy} onClick={() => file.current?.click()}>
            <Icon name="photo" />
            {sending ? "Saving" : "Choose my photo"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="edit-panel"
      onSubmit={async (e) => {
        e.preventDefault();
        const text = words.replace(/\s+/g, " ").trim();
        if (text) await props.onSave({ ...base, text }, text);
      }}
    >
      <label htmlFor="rzai-words">
        <b>Change these words</b>
      </label>
      <textarea id="rzai-words" autoFocus rows={Math.min(4, Math.ceil(picked.was.length / 40) || 1)} maxLength={1500} value={words} onChange={(e) => setWords(e.target.value)} />
      {everyPage}
      <div className="row">
        <button type="button" className="ws-pill" onClick={props.onCancel}>
          Cancel
        </button>
        <button className="ws-pill dark" disabled={props.busy || !words.trim() || words === picked.was}>
          {props.busy ? "Saving" : "Save"}
        </button>
      </div>
    </form>
  );
}
