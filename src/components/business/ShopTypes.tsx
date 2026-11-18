"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * "Made for every kind of shop": a row of shop types that slides sideways
 * as you scroll down the page. The section pins while the row moves.
 * People who ask for reduced motion get a normal sideways-scrolling row.
 */

type ShopType = {
  title: string;
  line: string;
  tags: string[];
  ad: { title: string; price: string };
  art: ReactNode;
};

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const types: ShopType[] = [
  {
    title: "Phone and gadget shops",
    line: "Phones, laptops, chargers and repairs.",
    tags: ["Phones", "Laptops", "Accessories"],
    ad: { title: "iPhone 13, 128GB", price: "₦485,000" },
    art: (
      <>
        <rect x="34" y="14" width="40" height="72" rx="8" className="fill-brand-50" {...S} />
        <path d="M48 22h12" {...S} />
        <circle cx="54" cy="76" r="3" className="fill-brand-500" stroke="none" />
        <path d="M82 52c6 0 10 4 10 10v10" {...S} />
        <rect x="86" y="70" width="12" height="16" rx="5" className="fill-brand-100" {...S} />
      </>
    ),
  },
  {
    title: "Fashion boutiques",
    line: "Native wear, dresses, shirts and fabrics.",
    tags: ["Native wear", "Dresses", "Fabrics"],
    ad: { title: "Ankara gown, size 12", price: "₦28,000" },
    art: (
      <>
        <path d="M60 14a6 6 0 1 1 6 6l-6 5" {...S} />
        <path d="M60 25 26 44h68L60 25Z" {...S} />
        <path d="M42 44 34 90h52l-8-46" className="fill-brand-50" {...S} />
        <path d="M44 62h32M42 74h36" {...S} />
      </>
    ),
  },
  {
    title: "Shoe stores",
    line: "Sneakers, heels, sandals and school shoes.",
    tags: ["Sneakers", "Heels", "Sandals"],
    ad: { title: "Leather loafers, 43", price: "₦35,000" },
    art: (
      <>
        <path d="M18 70V44l18 4 10 12 22 6c14 4 24 6 30 12v8H18Z" className="fill-brand-50" {...S} />
        <path d="M18 78h80M44 56l6-6M52 62l6-6" {...S} />
      </>
    ),
  },
  {
    title: "Furniture makers",
    line: "Sofas, beds, wardrobes and office chairs.",
    tags: ["Sofas", "Beds", "Office"],
    ad: { title: "3-seater sofa", price: "₦320,000" },
    art: (
      <>
        <path d="M26 50V36c0-6 4-10 10-10h48c6 0 10 4 10 10v14" {...S} />
        <path d="M18 56c0-4 3-7 7-7s7 3 7 7v8h56v-8c0-4 3-7 7-7s7 3 7 7v20H18V56Z" className="fill-brand-50" {...S} />
        <path d="M26 76v10M94 76v10" {...S} />
      </>
    ),
  },
  {
    title: "Auto parts dealers",
    line: "Tyres, batteries, engine parts and oil.",
    tags: ["Tyres", "Batteries", "Engine parts"],
    ad: { title: "Toyota Camry brake pads", price: "₦18,500" },
    art: (
      <>
        <circle cx="60" cy="52" r="34" className="fill-brand-50" {...S} />
        <circle cx="60" cy="52" r="14" {...S} />
        <path d="M60 18v20M60 66v20M26 52h20M74 52h20M36 28l14 14M70 62l14 14M84 28 70 42M50 62 36 76" {...S} />
      </>
    ),
  },
  {
    title: "Supermarkets",
    line: "Groceries, drinks, provisions and toiletries.",
    tags: ["Groceries", "Drinks", "Provisions"],
    ad: { title: "50kg bag of rice", price: "₦82,000" },
    art: (
      <>
        <path d="M30 22h8l3 8" {...S} />
        <rect x="46" y="22" width="12" height="20" rx="3" className="fill-brand-100" {...S} />
        <circle cx="72" cy="32" r="9" className="fill-brand-100" {...S} />
        <path d="M24 42h72l-8 40H32l-8-40Z" className="fill-brand-50" {...S} />
        <path d="M44 54v18M60 54v18M76 54v18" {...S} />
      </>
    ),
  },
  {
    title: "Beauty and cosmetics",
    line: "Hair, skincare, perfumes and makeup.",
    tags: ["Hair", "Skincare", "Perfume"],
    ad: { title: "Bone straight wig, 20\"", price: "₦95,000" },
    art: (
      <>
        <rect x="26" y="40" width="30" height="46" rx="6" className="fill-brand-50" {...S} />
        <path d="M34 40V30h14v10M38 30v-8h6v8" {...S} />
        <rect x="70" y="54" width="18" height="32" rx="3" className="fill-brand-100" {...S} />
        <path d="M72 54V40l14-6v20" {...S} />
      </>
    ),
  },
  {
    title: "Electronics stores",
    line: "TVs, sound systems, fridges and generators.",
    tags: ["TVs", "Fridges", "Generators"],
    ad: { title: "55\" Smart TV", price: "₦410,000" },
    art: (
      <>
        <rect x="16" y="20" width="88" height="54" rx="6" className="fill-brand-50" {...S} />
        <path d="M46 88h28M60 74v14" {...S} />
        <path d="M30 32l12 0" {...S} />
      </>
    ),
  },
  {
    title: "Building materials",
    line: "Cement, tiles, paint, roofing and plumbing.",
    tags: ["Cement", "Tiles", "Paint"],
    ad: { title: "Dangote cement, 50kg", price: "₦9,800" },
    art: (
      <>
        <path d="M18 86V58h84v28H18Z" className="fill-brand-50" {...S} />
        <path d="M18 72h84M46 58v14M74 58v14M32 72v14M60 72v14M88 72v14" {...S} />
        <rect x="34" y="18" width="40" height="16" rx="4" className="fill-brand-100" {...S} />
        <path d="M74 26h10v12H54v10" {...S} />
      </>
    ),
  },
  {
    title: "Baby shops",
    line: "Strollers, diapers, clothes and toys.",
    tags: ["Strollers", "Diapers", "Toys"],
    ad: { title: "Foldable stroller", price: "₦75,000" },
    art: (
      <>
        <path d="M28 30h16l8 30h44c0-18-14-32-32-32h-6" {...S} />
        <path d="M52 60h44l-6 12H58l-6-12Z" className="fill-brand-50" {...S} />
        <circle cx="58" cy="84" r="6" className="fill-brand-100" {...S} />
        <circle cx="88" cy="84" r="6" className="fill-brand-100" {...S} />
      </>
    ),
  },
  {
    title: "Kitchen and home",
    line: "Pots, blenders, gas cookers and decor.",
    tags: ["Cookware", "Appliances", "Decor"],
    ad: { title: "Non-stick pot set", price: "₦42,000" },
    art: (
      <>
        <path d="M26 46h68v24c0 9-7 16-16 16H42c-9 0-16-7-16-16V46Z" className="fill-brand-50" {...S} />
        <path d="M18 46h84M48 36h24M60 36v-8" {...S} />
        <path d="M46 20c0-4 4-4 4-8M60 20c0-4 4-4 4-8M74 20c0-4 4-4 4-8" {...S} />
      </>
    ),
  },
  {
    title: "Bookshops",
    line: "Textbooks, novels, stationery and school bags.",
    tags: ["Textbooks", "Novels", "Stationery"],
    ad: { title: "WAEC past questions", price: "₦3,500" },
    art: (
      <>
        <rect x="22" y="22" width="16" height="64" rx="3" className="fill-brand-100" {...S} />
        <rect x="42" y="30" width="16" height="56" rx="3" className="fill-brand-50" {...S} />
        <path d="m64 36 14-4 14 50-14 4-14-50Z" className="fill-brand-50" {...S} />
        <path d="M18 86h84" {...S} />
      </>
    ),
  },
];

function TypeCard({ t, i }: { t: ShopType; i: number }) {
  return (
    <article className="group relative flex h-[440px] w-[290px] shrink-0 flex-col overflow-hidden rounded-[28px] border border-line bg-card shadow-[0_24px_50px_-30px_rgb(11_15_14/0.3)] transition-transform duration-500 hover:-translate-y-2 sm:h-[480px] sm:w-[360px]">
      {/* Art */}
      <div className="relative h-[230px] overflow-hidden border-b border-line bg-paper sm:h-[260px]">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            backgroundImage: "linear-gradient(rgb(11 15 14 / 0.05) 1px, transparent 1px), linear-gradient(90deg, rgb(11 15 14 / 0.05) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <div aria-hidden className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-100/70 blur-[50px] transition-transform duration-700 group-hover:scale-125" />
        <svg viewBox="0 0 120 100" className="absolute left-1/2 top-[46%] h-32 w-36 -translate-x-1/2 -translate-y-1/2 text-brand-500 transition-transform duration-700 group-hover:-translate-y-[56%] group-hover:scale-110 sm:h-36 sm:w-40" aria-hidden>
          {t.art}
        </svg>
        {/* A sample ad */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2.5 rounded-xl border border-line bg-card/95 px-3 py-2 shadow-[var(--shadow-card)] backdrop-blur transition-transform duration-500 group-hover:-translate-y-1">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold">{t.ad.title}</span>
            <span className="block text-[13px] font-extrabold">{t.ad.price}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-white">
            <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.4 7.5 9.5 4.4-1.1 7.5-4.9 7.5-9.5V6L12 3Z" />
            </svg>
            Business
          </span>
        </div>
        <span className="absolute left-4 top-4 font-mono text-xs text-subtle">{String(i + 1).padStart(2, "0")}</span>
      </div>
      {/* Text */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-xl font-extrabold leading-tight tracking-[-0.02em] sm:text-2xl">{t.title}</h3>
        <p className="mt-1.5 text-sm text-muted">{t.line}</p>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
          {t.tags.map((tag) => (
            <span key={tag} className="rounded-md border border-line px-2 py-0.5 font-mono text-[11px] text-ink-3">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

const edge = "pl-4 pr-4 sm:pl-6 sm:pr-6 lg:pl-[max(2rem,calc((100vw-1280px)/2+2rem))] lg:pr-[max(2rem,calc((100vw-1280px)/2+2rem))]";

export function ShopTypes() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }

    let distance = 0;
    let raf = 0;

    const update = () => {
      const top = section.getBoundingClientRect().top;
      const p = distance > 0 ? Math.min(1, Math.max(0, -top / distance)) : 0;
      track.style.transform = `translate3d(${-p * distance}px,0,0)`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };
    const measure = () => {
      distance = Math.max(0, track.scrollWidth - window.innerWidth);
      section.style.height = `${window.innerHeight + distance}px`;
      update();
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
      section.style.height = "";
    };
  }, []);

  const heading = (
    <div className={cn("flex items-end justify-between gap-6", edge)}>
      <div>
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-500">
          <span className="h-px w-6 bg-brand-500/50" />
          Who it&apos;s for
        </p>
        <h2 className="mt-3 text-[34px] font-extrabold leading-[1] tracking-[-0.04em] sm:text-5xl lg:text-6xl">
          Made for every
          <br />
          kind of <span className="font-serif font-normal italic tracking-[-0.02em] text-brand-500">shop</span>
        </h2>
      </div>
      <div className="hidden w-48 shrink-0 pb-2 sm:block">
        <p className="text-right text-sm text-muted">If buyers can walk in, it belongs here.</p>
        {still ? null : (
          <span className="mt-4 block h-1 overflow-hidden rounded-full bg-line">
            <span ref={barRef} className="block h-full origin-left scale-x-0 rounded-full bg-brand-500" />
          </span>
        )}
      </div>
    </div>
  );

  if (still) {
    return (
      <section className="relative py-16">
        {heading}
        <div className={cn("mt-10 flex gap-5 overflow-x-auto pb-6", edge)}>
          {types.map((t, i) => (
            <TypeCard key={t.title} t={t} i={i} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="relative" style={{ height: "300vh" }}>
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden pt-14">
        {heading}
        <div ref={trackRef} className={cn("mt-8 flex w-max gap-5 will-change-transform sm:mt-12", edge)}>
          {types.map((t, i) => (
            <TypeCard key={t.title} t={t} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
