import { LogoMark } from "@/components/brand/Logo";
import { ShieldCheck } from "@/components/ui/Badge";
import { ShopIllustration } from "./ShopIllustration";

const perks = [
  {
    title: "Your own business page",
    body: "A beautiful page with your shop photos, opening hours and every ad you post, all in one link you can share.",
    icon: (
      <>
        <rect x="3.5" y="4" width="17" height="16" rx="3" />
        <path d="M3.5 9h17M8 13.5h4M8 16.5h8" />
      </>
    ),
  },
  {
    title: "Buyers find your shop",
    body: "Your address, a map pin and one-tap directions bring buyers straight to your door.",
    icon: (
      <>
        <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
  },
  {
    title: "Trusted business badge",
    body: "Every business is checked by our team. Your name and badge show on all your ads, so buyers choose you first.",
    icon: (
      <>
        <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.4 7.5 9.5 4.4-1.1 7.5-4.9 7.5-9.5V6L12 3Z" />
        <path d="m8.8 12 2.2 2.2 4.2-4.4" />
      </>
    ),
  },
  {
    title: "Stand out from the crowd",
    body: "Show you're a real shop, not just another seller. Registered with CAC? Get an extra badge too.",
    icon: (
      <>
        <path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9L12 3Z" />
      </>
    ),
  },
];

const steps = [
  { title: "Tell us about your shop", body: "Name, what you sell and opening hours." },
  { title: "Add photos and location", body: "3 to 10 photos, including the front of your shop." },
  { title: "We check it", body: "Usually within 1–2 working days." },
  { title: "Go live", body: "Your business page and badge go up straight away." },
];

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

/** The pitch for business accounts: what they get, how it works, and a preview of their page. */
export function BusinessIntro({ onStart }: { onStart: () => void }) {
  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[28px] bg-[radial-gradient(120%_120%_at_0%_0%,#eaf4ee_0%,#ffffff_55%,#f3f2ed_100%)] p-6 ring-1 ring-line sm:p-10">
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-brand-700 ring-1 ring-brand-200">
              <ShieldCheck className="h-3.5 w-3.5" /> For shops and businesses
            </span>
            <h1 className="mt-4 text-[34px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-5xl">
              Bring your shop <span className="text-brand-500">online.</span>
              <br className="hidden sm:block" /> Get found. Sell more.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-3 sm:text-base">
              Turn your shop into a trusted business on Rezlify, with your own page, a business badge on every ad, and directions that bring buyers to your door.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStart}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-[12px] bg-ink px-7 text-[15px] font-semibold text-white shadow-[0_10px_24px_-10px_rgb(11_15_14/0.6)] transition-transform hover:-translate-y-0.5"
              >
                Upgrade to a business
                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M4 10h12M11 5l5 5-5 5" />
                </svg>
              </button>
              <span className="text-sm text-muted">Takes about 5 minutes</span>
            </div>
          </div>
          <ShopIllustration className="mx-auto w-full max-w-[400px]" />
        </div>
      </section>

      {/* Perks */}
      <section className="grid gap-3 sm:grid-cols-2">
        {perks.map((p, i) => (
          <div
            key={p.title}
            className="animate-fade-up rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)]"
            style={{ animationDelay: `${120 + i * 70}ms` }}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-brand-500">
              <Icon>{p.icon}</Icon>
            </span>
            <h3 className="mt-3 text-base font-bold">{p.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{p.body}</p>
          </div>
        ))}
      </section>

      {/* Preview of their page */}
      <section className="grid items-center gap-6 rounded-[24px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Your business page</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.02em]">A home for your shop on Rezlify</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Share one link on WhatsApp, Instagram or your flyers. Buyers see your shop, your goods and how to find you, and chat with you right away.
          </p>
        </div>
        <div aria-hidden className="overflow-hidden rounded-[18px] border border-line bg-paper">
          <div className="relative h-28 bg-[linear-gradient(135deg,#054f31,#3a8a60)]">
            <div className="absolute inset-0 opacity-25 [background-image:repeating-linear-gradient(90deg,#fff_0_22px,transparent_22px_44px)]" />
          </div>
          <div className="px-4 pb-4">
            <div className="-mt-7 flex items-end gap-3">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-card shadow-[var(--shadow-card)] ring-4 ring-paper">
                <LogoMark className="h-8 w-8" title="" />
              </span>
              <div className="pb-1">
                <p className="text-[15px] font-extrabold leading-tight">Your Shop Name</p>
                <div className="mt-1 flex gap-1">
                  <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">Business</span>
                  <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-[10px] font-bold text-brand-700">CAC registered</span>
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-muted">
              <span className="h-2 w-2 rounded-full bg-brand-400" /> Open now · Akure, Ondo
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {["#dfeee5", "#f5e7c4", "#e8e6df"].map((c) => (
                <span key={c} className="aspect-square rounded-lg" style={{ background: c }} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="rounded-[24px] bg-ink p-6 text-white sm:p-8">
        <h2 className="text-xl font-extrabold tracking-[-0.01em]">How it works</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="relative">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-[#f5b52e] ring-1 ring-white/15">{i + 1}</span>
              <p className="mt-3 font-semibold">{s.title}</p>
              <p className="mt-0.5 text-sm text-white/65">{s.body}</p>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={onStart}
          className="mt-7 inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-white text-[15px] font-semibold text-ink transition-colors hover:bg-sand sm:w-auto sm:px-8"
        >
          Upgrade to a business
        </button>
      </section>
    </div>
  );
}
