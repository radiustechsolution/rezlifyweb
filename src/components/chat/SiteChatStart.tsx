"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChatError, startSiteChat } from "@/lib/chat";
import { cn } from "@/lib/utils";

const quick = ["Hello, I have a question.", "Is this still available?", "Do you deliver?", "Can I see more photos?"];

/** The first message to a business, from its website. Signed-out visitors go to sign in and come straight back. */
export function SiteChatStart({ name, title }: { name: string; title: string }) {
  const router = useRouter();
  const [text, setText] = useState(quick[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return setError("Write a message first.");
    setBusy(true);
    setError("");
    const next = encodeURIComponent(`/messages/new?site=${name}`);
    try {
      const conversation = await startSiteChat(name, body);
      router.push(`/messages/${conversation.id}`);
    } catch (err) {
      if (err instanceof ChatError && err.status === 401) return router.push(`/login?next=${next}`);
      if (err instanceof ChatError && err.code === "email_unverified") return router.push(`/verify-email?next=${next}`);
      setError(err instanceof Error ? err.message : "Message not sent. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-10 sm:py-16">
      <form onSubmit={send} className="rounded-[24px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-7">
        <h1 className="text-xl font-extrabold tracking-[-0.01em]">Message {title}</h1>
        <p className="mt-1 text-sm text-muted">It goes to their Rezlify inbox, and you will see their reply here. You can also call them from the chat.</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {quick.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setText(q)}
              className={cn("rounded-full border px-3 py-1.5 text-sm transition-colors", text === q ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-3 hover:border-ink/30 hover:text-ink")}
            >
              {q}
            </button>
          ))}
        </div>

        <label htmlFor="site-chat-text" className="sr-only">Your message</label>
        <textarea
          id="site-chat-text"
          rows={4}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write your message"
          className="mt-4 w-full resize-none rounded-[12px] border border-line-strong bg-paper px-3.5 py-3 text-[15px] leading-relaxed text-ink placeholder:text-subtle focus:border-ink/40 focus:outline-none focus:ring-4 focus:ring-ink/5"
        />
        {error ? <p role="alert" className="mt-2 text-sm text-danger-600">{error}</p> : null}

        <button type="submit" disabled={busy} className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-ink text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
          {busy ? "Sending…" : "Send message"}
        </button>
      </form>
    </main>
  );
}
