"use client";

/**
 * The page people see before they apply for a business account.
 * Being rebuilt one section at a time, starting with the hero.
 */

const photo = (id: number, width = 1920) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;

function StartButton({ onStart, className = "" }: { onStart: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onStart}
      className={`inline-flex h-12 items-center justify-center whitespace-nowrap rounded-[10px] bg-ink px-7 text-[15px] font-bold text-white transition-colors hover:bg-ink-3 ${className}`}
    >
      Upgrade to a business
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Hero: a full-width photo with a white card on it                    */
/* ------------------------------------------------------------------ */

function Hero({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative">
      {/* Photo */}
      <div className="relative h-[300px] overflow-hidden bg-sand sm:h-[420px] lg:h-[600px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo(10375824)}
          srcSet={`${photo(10375824, 960)} 960w, ${photo(10375824, 1600)} 1600w, ${photo(10375824, 2400)} 2400w`}
          sizes="100vw"
          alt="A shop owner smiling outside her shop"
          fetchPriority="high"
          className="h-full w-full object-cover object-[center_30%] lg:object-[70%_30%]"
        />
        {/* Soft shade on the left so the card sits well on any photo */}
        <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-r from-black/25 via-black/5 to-transparent lg:block" />
      </div>

      {/* Card: overlaps the photo on phones, sits on it on desktop */}
      <div className="container-x relative -mt-16 sm:-mt-24 lg:absolute lg:inset-x-0 lg:top-1/2 lg:mt-0 lg:-translate-y-1/2">
        <div className="animate-fade-up rounded-2xl bg-card p-6 shadow-[0_24px_60px_-20px_rgb(11_15_14/0.35)] motion-reduce:animate-none sm:p-9 lg:max-w-[440px] lg:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-500">Rezlify for business</p>
          <h1 className="mt-3 text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[40px] lg:text-[36px]">
            Bring your shop online. Get found. Sell more.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted sm:text-[17px] lg:text-[15px]">
            Give buyers a reason to choose you: your own shop page, a business badge on every ad, and directions straight to your door.
          </p>
          <div className="mt-7 flex flex-col lg:mt-6 gap-3 sm:flex-row sm:items-center sm:gap-5">
            <StartButton onStart={onStart} />
            <span className="text-sm text-muted">Takes about 5 minutes</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function BusinessIntro({ onStart }: { onStart: () => void }) {
  return (
    <div className="bg-card pb-16 lg:pb-0">
      <Hero onStart={onStart} />
    </div>
  );
}
