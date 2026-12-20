import { STUDIO_ORIGIN } from "@/lib/studio-host";

/**
 * Home page: a slim card for sellers, between the search banner and the shelves. Buyers can walk past it;
 * someone who sells (or writes, or takes photos) sees at once that Rezlify has a place to run it from.
 * On a phone the button sits under the words, so the words get the full width; from `sm` up it is one row.
 */
export function StudioInvite({ className }: { className?: string }) {
  return (
    <section aria-label="Rezlify Studio" className={className}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 rounded-[20px] border border-line bg-card p-3.5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4 sm:p-5">
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-brand-500 text-white sm:h-11 sm:w-11">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7.5" height="9" rx="1.8" />
            <rect x="13.5" y="3" width="7.5" height="5" rx="1.8" />
            <rect x="13.5" y="11" width="7.5" height="10" rx="1.8" />
            <rect x="3" y="15" width="7.5" height="6" rx="1.8" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-extrabold leading-snug tracking-[-0.01em] sm:text-base">Selling here? Get your own website.</p>
          <p className="mt-0.5 text-[13px] leading-snug text-muted sm:text-sm">Orders, books, galleries and a shop page.</p>
        </div>
        <a
          href={STUDIO_ORIGIN}
          className="col-span-2 inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-3 sm:col-span-1 sm:h-11"
        >
          Open Studio
        </a>
      </div>
    </section>
  );
}
