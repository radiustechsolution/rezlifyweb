import type { Metadata } from "next";
import { FeedView } from "@/components/feed/FeedView";

export const metadata: Metadata = {
  title: "Feed · Rezlify",
  description: "See what artisans and businesses near you are working on, and ask for the help you need.",
  alternates: { canonical: "/feed" },
};

/** The feed: work from businesses and artisans, and requests from people. */
export default function FeedPage() {
  return (
    <div className="container-x py-5 sm:py-8">
      <div className="mx-auto mb-4 max-w-xl">
        <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Feed</h1>
        <p className="mt-1 text-sm text-muted">Work from artisans and businesses, and what people near you need.</p>
      </div>
      <FeedView />
    </div>
  );
}
