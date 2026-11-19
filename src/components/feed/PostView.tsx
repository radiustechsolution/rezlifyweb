"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PostCard } from "@/components/feed/PostCard";
import type { Post } from "@/lib/feed";

/** One post on its own page: where a chat about a post links back to. */
export function PostView({ id }: { id: string }) {
  const [post, setPost] = useState<Post | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "gone" | "error">("loading");

  useEffect(() => {
    let live = true;
    fetch(`/api/posts/${id}`, { headers: { Accept: "application/json" }, cache: "no-store" })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as { data?: Post };
        if (!live) return;
        if (res.status === 404) return setState("gone");
        if (!res.ok || !body.data) return setState("error");
        setPost(body.data);
        setState("ready");
      })
      .catch(() => live && setState("error"));
    return () => {
      live = false;
    };
  }, [id]);

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/feed" className="text-sm font-semibold text-muted hover:text-ink">
        ← Feed
      </Link>
      <div className="mt-3">
        {state === "loading" ? (
          <div className="h-64 animate-pulse rounded-[20px] bg-card" />
        ) : state === "ready" && post ? (
          <PostCard post={post} onDeleted={() => setState("gone")} commentsOpen />
        ) : (
          <div className="rounded-[20px] border border-line bg-card px-6 py-12 text-center">
            <p className="font-bold">{state === "gone" ? "This post isn't available" : "We couldn't load this post"}</p>
            <p className="mt-1 text-sm text-muted">{state === "gone" ? "It may have been deleted." : "Please try again in a moment."}</p>
          </div>
        )}
      </div>
    </div>
  );
}
