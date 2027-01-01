"use client";

import { useState } from "react";
import type { RezProject } from "@/lib/rezai";
import { Icon } from "./Icon";

type Message = RezProject["messages"][number];

function time(at: string) {
  const then = new Date(at);
  if (Number.isNaN(then.getTime())) return "";
  const today = then.toDateString() === new Date().toDateString();
  return then.toLocaleString("en-NG", today ? { hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

/** One answer from the builder, with what can be done about it underneath. */
export function Reply({ message, onUndo, busy }: { message: Message; onUndo?: () => void; busy: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="reply">
      <div className="msg">{message.text}</div>
      <div className="after">
        {onUndo && (
          <button type="button" aria-label="Undo this change" title="Undo this change" disabled={busy} onClick={onUndo}>
            <Icon name="history" />
          </button>
        )}
        <button
          type="button"
          aria-label={copied ? "Copied" : "Copy this reply"}
          title="Copy"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(message.text);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            } catch {
              // The words can still be selected by hand.
            }
          }}
        >
          <Icon name={copied ? "done" : "copy"} />
        </button>
        {message.at && <time dateTime={message.at}>{time(message.at)}</time>}
      </div>
    </div>
  );
}
