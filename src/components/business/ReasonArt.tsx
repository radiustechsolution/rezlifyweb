/**
 * Flat illustrations for "Reasons shops upgrade".
 * Ink outlines, Rezlify greens and white, each on its own soft background.
 */

const INK = "#0b0f0e";
const GREEN = "#054f31";
const MID = "#3a8a60";
const SOFT = "#a3cdb4";
const PALE = "#cfe6d8";
const WHITE = "#ffffff";

const line = { stroke: INK, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** A phone showing a shop page, with "share" bubbles flying out of it. */
export function ShopLinkArt() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden>
      <ellipse cx="205" cy="272" rx="110" ry="10" fill={INK} opacity="0.08" />
      {/* Phone */}
      <rect x="148" y="32" width="114" height="236" rx="18" fill={WHITE} {...line} />
      <rect x="186" y="42" width="38" height="7" rx="3.5" fill={INK} />
      {/* Cover: the storefront */}
      <rect x="158" y="58" width="94" height="56" rx="8" fill={MID} />
      <path d="M158 74h94" stroke={WHITE} strokeWidth="3" />
      <path d="M166 66h12M188 66h12M210 66h12M232 66h12" stroke={WHITE} strokeWidth="5" strokeLinecap="round" />
      <rect x="196" y="84" width="18" height="30" rx="2" fill={GREEN} />
      <rect x="166" y="84" width="24" height="18" rx="2" fill={PALE} />
      <rect x="220" y="84" width="24" height="18" rx="2" fill={PALE} />
      {/* Avatar + name */}
      <circle cx="176" cy="118" r="14" fill={WHITE} {...line} />
      <path d="M170 116h12l-2 6h-8z" fill={GREEN} />
      <rect x="196" y="122" width="44" height="6" rx="3" fill={INK} />
      <rect x="160" y="140" width="64" height="5" rx="2.5" fill={SOFT} />
      {/* Ads grid */}
      <rect x="160" y="156" width="42" height="42" rx="7" fill={PALE} />
      <rect x="208" y="156" width="42" height="42" rx="7" fill={PALE} />
      <rect x="160" y="204" width="42" height="42" rx="7" fill={PALE} />
      <rect x="208" y="204" width="42" height="42" rx="7" fill={PALE} />
      <rect x="174" y="166" width="14" height="22" rx="3" fill={WHITE} stroke={INK} strokeWidth="2.5" />
      <path d="M222 172l7-5 7 5v14h-14z" fill={GREEN} />
      <circle cx="181" cy="225" r="9" fill={MID} />
      <rect x="219" y="217" width="20" height="16" rx="3" fill={INK} />

      {/* Share bubbles */}
      <g>
        <rect x="40" y="70" width="88" height="44" rx="14" fill={GREEN} />
        <path d="M128 98l14 10-18-2" fill={GREEN} />
        <path d="M66 92a8 8 0 0 1 8-8h8M90 92a8 8 0 0 1-8 8h-8M74 92h16" stroke={WHITE} strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <g>
        <rect x="282" y="120" width="82" height="44" rx="14" fill={WHITE} {...line} />
        <path d="M282 150l-14 10 18-4" fill={WHITE} {...line} />
        <circle cx="306" cy="142" r="5" fill={GREEN} />
        <circle cx="340" cy="132" r="5" fill={GREEN} />
        <circle cx="340" cy="152" r="5" fill={GREEN} />
        <path d="M310 140l26-6M310 144l26 6" stroke={GREEN} strokeWidth="2.5" />
      </g>
      <g>
        <rect x="56" y="178" width="72" height="34" rx="12" fill={WHITE} {...line} />
        <rect x="68" y="190" width="30" height="5" rx="2.5" fill={INK} />
        <rect x="68" y="199" width="46" height="5" rx="2.5" fill={SOFT} />
      </g>
      {/* Sparkles */}
      <path d="M300 60v16M292 68h16" stroke={MID} strokeWidth="3" strokeLinecap="round" />
      <path d="M100 40v10M95 45h10" stroke={MID} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** An ad card with the business badge, and a big checked shield. */
export function TrustArt() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden>
      <ellipse cx="190" cy="272" rx="120" ry="10" fill={INK} opacity="0.08" />
      {/* Ad card, slightly tilted */}
      <g transform="rotate(-5 180 160)">
        <rect x="92" y="54" width="176" height="210" rx="16" fill={WHITE} {...line} />
        <rect x="104" y="66" width="152" height="104" rx="10" fill={PALE} />
        <rect x="160" y="84" width="40" height="68" rx="8" fill={WHITE} stroke={INK} strokeWidth="3" />
        <rect x="168" y="92" width="24" height="44" rx="3" fill={SOFT} />
        <rect x="104" y="184" width="82" height="9" rx="4.5" fill={INK} />
        <rect x="104" y="200" width="120" height="6" rx="3" fill={SOFT} />
        <path d="M104 220h152" stroke={INK} strokeWidth="2" opacity="0.15" />
        <rect x="104" y="232" width="56" height="7" rx="3.5" fill={INK} />
        <rect x="168" y="227" width="74" height="18" rx="9" fill={INK} />
        <path d="M180 232l-4 1.6v2.6c0 2.3 1.6 4.2 4 4.8 2.4-.6 4-2.5 4-4.8v-2.6z" fill={WHITE} />
        <rect x="190" y="234" width="42" height="4.5" rx="2.25" fill={WHITE} />
      </g>
      {/* Big shield */}
      <g>
        <path d="M290 58l-52 20v38c0 32 22 58 52 66 30-8 52-34 52-66V78z" fill={GREEN} {...line} />
        <path d="M266 118l16 16 32-34" stroke={WHITE} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
      {/* CAC certificate peeking out */}
      <g transform="rotate(8 330 230)">
        <rect x="292" y="196" width="78" height="62" rx="8" fill={WHITE} {...line} />
        <rect x="304" y="210" width="40" height="6" rx="3" fill={INK} />
        <rect x="304" y="222" width="54" height="5" rx="2.5" fill={SOFT} />
        <circle cx="352" cy="242" r="9" fill={MID} />
      </g>
      {/* Sparkles */}
      <path d="M70 92v14M63 99h14" stroke={MID} strokeWidth="3" strokeLinecap="round" />
      <path d="M356 40v10M351 45h10" stroke={MID} strokeWidth="3" strokeLinecap="round" />
      <circle cx="232" cy="40" r="4" fill={SOFT} />
    </svg>
  );
}

/** A map with a route to a little shopfront, and a phone giving directions. */
export function WalkInArt() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden>
      <ellipse cx="200" cy="274" rx="140" ry="10" fill={INK} opacity="0.08" />
      {/* Map */}
      <rect x="60" y="40" width="290" height="220" rx="18" fill={WHITE} {...line} />
      <path d="M60 150h290M190 40v220" stroke={PALE} strokeWidth="18" />
      <path d="M60 96c70 10 120 40 290 18" stroke={PALE} strokeWidth="10" fill="none" />
      <rect x="82" y="60" width="50" height="34" rx="6" fill={PALE} opacity="0.7" />
      <rect x="228" y="190" width="64" height="44" rx="6" fill={PALE} opacity="0.7" />
      {/* Route */}
      <path d="M110 232c30-10 50-40 80-60s70-20 100-60" stroke={GREEN} strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" fill="none" />
      {/* Shopfront at the end of the route */}
      <g>
        <rect x="262" y="72" width="70" height="52" rx="4" fill={WHITE} {...line} />
        <path d="M256 72h82l-6 16h-70z" fill={GREEN} {...line} />
        <path d="M274 72l-3 16M292 72l-1 16M310 72l1 16M328 72l3 16" stroke={WHITE} strokeWidth="5" />
        <rect x="286" y="96" width="20" height="28" rx="2" fill={GREEN} />
        <rect x="270" y="96" width="12" height="12" rx="2" fill={PALE} />
        <rect x="312" y="96" width="12" height="12" rx="2" fill={PALE} />
      </g>
      {/* Pin */}
      <g>
        <path d="M296 62s-22-22-22-38a22 22 0 0 1 44 0c0 16-22 38-22 38z" fill={GREEN} {...line} />
        <circle cx="296" cy="24" r="8" fill={WHITE} />
      </g>
      {/* Phone giving directions */}
      <g transform="rotate(-8 110 210)">
        <rect x="72" y="150" width="78" height="128" rx="14" fill={WHITE} {...line} />
        <rect x="82" y="168" width="58" height="56" rx="8" fill={PALE} />
        <path d="M92 214c12-6 18-20 30-26s16-6 20-10" stroke={GREEN} strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" fill="none" />
        <circle cx="130" cy="180" r="5" fill={GREEN} />
        <rect x="82" y="234" width="58" height="18" rx="9" fill={INK} />
        <rect x="94" y="241" width="34" height="4.5" rx="2.25" fill={WHITE} />
      </g>
      {/* Sparkles */}
      <path d="M372 170v12M366 176h12" stroke={MID} strokeWidth="3" strokeLinecap="round" />
      <path d="M40 120v10M35 125h10" stroke={MID} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
