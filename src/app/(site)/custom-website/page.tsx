import type { Metadata } from "next";
import { ExpertsForm } from "@/components/sites/ExpertsForm";

export const metadata: Metadata = {
  title: "Custom website: talk to our experts",
  description: "Need more than a Rezlify webpage? Our team designs, builds and hosts custom websites for Nigerian businesses: online stores, bookings, company sites and apps.",
  alternates: { canonical: "/custom-website" },
};

/** "Talk to our experts": a custom website built and hosted by our team. */
export default function CustomWebsitePage() {
  return (
    <div className="container-x py-8 sm:py-14">
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_1.3fr] lg:gap-12">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">Talk to our experts</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">A custom website, built and hosted for you</h1>
          <p className="mt-3 text-[15px] text-muted">
            When a Rezlify webpage isn&apos;t enough: online payments, bookings, member logins, your own design, or a mobile app. Tell us what you need and our team will
            plan it with you, build it and keep it running.
          </p>
          <ul className="mt-6 space-y-3">
            {[
              ["Tell us what you need", "Tick what matters and share any examples you like."],
              ["Get a clear quote", "We reach you within one working day, ask a few questions and send a price."],
              ["We build and host it", "Design, building, your domain and hosting, all looked after by our team."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                <span className="text-sm">
                  <span className="font-semibold">{t}</span>
                  <span className="block text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <ExpertsForm />
      </div>
    </div>
  );
}
