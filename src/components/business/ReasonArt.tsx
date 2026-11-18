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

/* ------------------------------------------------------------------ */
/* "How to begin" steps                                                */
/* ------------------------------------------------------------------ */

/** Step 1: a short form with the shop name, what it sells and opening hours. */
export function FormArt() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden>
      <ellipse cx="200" cy="276" rx="130" ry="10" fill={INK} opacity="0.08" />
      <rect x="92" y="28" width="216" height="244" rx="18" fill={WHITE} {...line} />
      {/* Progress */}
      <rect x="112" y="48" width="40" height="6" rx="3" fill={GREEN} />
      <rect x="158" y="48" width="40" height="6" rx="3" fill={PALE} />
      <rect x="204" y="48" width="40" height="6" rx="3" fill={PALE} />
      <rect x="250" y="48" width="38" height="6" rx="3" fill={PALE} />
      {/* Name field */}
      <rect x="112" y="72" width="60" height="6" rx="3" fill={INK} />
      <rect x="112" y="86" width="176" height="34" rx="8" fill={WHITE} stroke={INK} strokeWidth="2.5" />
      <rect x="124" y="99" width="84" height="8" rx="4" fill={SOFT} />
      <path d="M216 95v16" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" />
      {/* What you sell: chips */}
      <rect x="112" y="134" width="74" height="6" rx="3" fill={INK} />
      <rect x="112" y="148" width="62" height="24" rx="12" fill={GREEN} />
      <rect x="124" y="157" width="38" height="6" rx="3" fill={WHITE} />
      <rect x="180" y="148" width="52" height="24" rx="12" fill={WHITE} stroke={INK} strokeWidth="2.5" />
      <rect x="192" y="157" width="28" height="6" rx="3" fill={SOFT} />
      <rect x="238" y="148" width="50" height="24" rx="12" fill={GREEN} />
      <rect x="250" y="157" width="26" height="6" rx="3" fill={WHITE} />
      {/* Opening hours */}
      <rect x="112" y="186" width="64" height="6" rx="3" fill={INK} />
      <rect x="112" y="200" width="176" height="34" rx="8" fill={WHITE} stroke={INK} strokeWidth="2.5" />
      <circle cx="132" cy="217" r="8" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <path d="M132 212v5l3 2" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <rect x="148" y="213" width="92" height="7" rx="3.5" fill={SOFT} />
      {/* Continue */}
      <rect x="196" y="244" width="92" height="18" rx="9" fill={INK} />
      {/* Shop sign floating beside */}
      <g transform="rotate(8 340 92)">
        <rect x="304" y="70" width="74" height="44" rx="8" fill={GREEN} {...line} />
        <rect x="316" y="84" width="50" height="7" rx="3.5" fill={WHITE} />
        <rect x="316" y="96" width="32" height="5" rx="2.5" fill={SOFT} />
      </g>
      <path d="M56 120v14M49 127h14" stroke={MID} strokeWidth="3" strokeLinecap="round" />
      <path d="M350 200v10M345 205h10" stroke={MID} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Step 2: a phone taking photos of the shop, with the photos and a map pin. */
export function PhotosArt() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden>
      <ellipse cx="200" cy="276" rx="140" ry="10" fill={INK} opacity="0.08" />
      {/* Photos fanned out */}
      <g transform="rotate(-10 120 140)">
        <rect x="58" y="80" width="112" height="96" rx="10" fill={WHITE} {...line} />
        <rect x="68" y="90" width="92" height="66" rx="6" fill={PALE} />
        <path d="M68 108h92" stroke={GREEN} strokeWidth="10" />
        <path d="M76 103h10M96 103h10M116 103h10M136 103h10" stroke={WHITE} strokeWidth="5" strokeLinecap="round" />
        <rect x="104" y="120" width="18" height="36" rx="2" fill={GREEN} />
      </g>
      <g transform="rotate(6 280 150)">
        <rect x="232" y="96" width="112" height="96" rx="10" fill={WHITE} {...line} />
        <rect x="242" y="106" width="92" height="66" rx="6" fill={PALE} />
        <path d="M252 160h72M252 140h72M252 120h72" stroke={SOFT} strokeWidth="4" />
        <rect x="262" y="124" width="12" height="16" rx="2" fill={INK} />
        <rect x="286" y="128" width="16" height="12" rx="2" fill={MID} />
        <rect x="306" y="146" width="14" height="14" rx="2" fill={GREEN} />
      </g>
      {/* Phone with camera view */}
      <rect x="150" y="60" width="104" height="200" rx="18" fill={WHITE} {...line} />
      <rect x="162" y="80" width="80" height="128" rx="8" fill={INK} />
      <rect x="170" y="96" width="64" height="70" rx="4" fill={PALE} />
      <path d="M170 112h64" stroke={GREEN} strokeWidth="9" />
      <rect x="194" y="128" width="16" height="38" rx="2" fill={GREEN} />
      <path d="M170 92h10v-4M234 92h-10v-4M170 172h10v4M234 172h-10v4" stroke={WHITE} strokeWidth="2.5" />
      <circle cx="202" cy="232" r="14" fill={WHITE} stroke={INK} strokeWidth="3" />
      <circle cx="202" cy="232" r="9" fill={GREEN} />
      {/* Pin */}
      <g>
        <path d="M330 72s-20-20-20-34a20 20 0 0 1 40 0c0 14-20 34-20 34z" fill={GREEN} {...line} />
        <circle cx="330" cy="38" r="7" fill={WHITE} />
      </g>
      <path d="M64 40v14M57 47h14" stroke={MID} strokeWidth="3" strokeLinecap="round" />
      <path d="M370 230v10M365 235h10" stroke={MID} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Step 3: an approval email and the business badge going live. */
export function ApprovedArt() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden>
      <ellipse cx="200" cy="276" rx="130" ry="10" fill={INK} opacity="0.08" />
      {/* Envelope */}
      <g transform="rotate(-6 150 170)">
        <rect x="62" y="110" width="176" height="124" rx="12" fill={WHITE} {...line} />
        <path d="M66 116l84 62 84-62" fill="none" {...line} />
        <rect x="80" y="70" width="140" height="92" rx="8" fill={WHITE} {...line} />
        <rect x="96" y="86" width="72" height="8" rx="4" fill={INK} />
        <rect x="96" y="102" width="104" height="6" rx="3" fill={SOFT} />
        <rect x="96" y="116" width="86" height="6" rx="3" fill={SOFT} />
        <path d="M66 230l60-46M234 230l-60-46" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* Green tick */}
      <circle cx="236" cy="78" r="30" fill={GREEN} {...line} />
      <path d="M222 78l10 10 18-20" stroke={WHITE} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Business badge card */}
      <g transform="rotate(5 300 200)">
        <rect x="244" y="160" width="124" height="80" rx="14" fill={WHITE} {...line} />
        <circle cx="272" cy="188" r="14" fill={PALE} stroke={INK} strokeWidth="2.5" />
        <rect x="294" y="180" width="56" height="7" rx="3.5" fill={INK} />
        <rect x="294" y="193" width="40" height="5" rx="2.5" fill={SOFT} />
        <rect x="258" y="212" width="80" height="18" rx="9" fill={INK} />
        <path d="M270 217l-4 1.6v2.6c0 2.3 1.6 4.2 4 4.8 2.4-.6 4-2.5 4-4.8v-2.6z" fill={WHITE} />
        <rect x="280" y="219" width="48" height="4.5" rx="2.25" fill={WHITE} />
      </g>
      {/* Confetti */}
      <path d="M300 60v14M293 67h14" stroke={MID} strokeWidth="3" strokeLinecap="round" />
      <path d="M48 70v10M43 75h10" stroke={MID} strokeWidth="3" strokeLinecap="round" />
      <circle cx="320" cy="120" r="4" fill={SOFT} />
      <circle cx="40" cy="190" r="5" fill={SOFT} />
      <rect x="352" y="100" width="10" height="10" rx="2" transform="rotate(20 357 105)" fill={MID} />
    </svg>
  );
}
