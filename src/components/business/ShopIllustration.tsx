/**
 * An original illustration for the business account page: a Nigerian street shop with a striped
 * awning, goods in the window, a map pin and a "verified" shield floating beside it.
 * Pure SVG in Rezlify colours, so it's sharp at any size and needs no image file.
 */
export function ShopIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 340" className={className} role="img" aria-label="A shop with a Rezlify sign">
      <defs>
        <linearGradient id="si-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eaf4ee" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="si-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#f3f2ed" />
        </linearGradient>
        <clipPath id="si-window">
          <rect x="92" y="170" width="132" height="92" rx="8" />
        </clipPath>
      </defs>

      {/* Soft backdrop */}
      <circle cx="210" cy="170" r="150" fill="url(#si-sky)" />
      <ellipse cx="210" cy="300" rx="170" ry="16" fill="#0b0f0e" opacity="0.06" />

      {/* Building */}
      <rect x="70" y="92" width="280" height="200" rx="14" fill="url(#si-wall)" stroke="#e4e2da" strokeWidth="2" />
      {/* Sign board with the Rezlify cart */}
      <rect x="140" y="104" width="140" height="34" rx="10" fill="#054f31" />
      <g transform="translate(152 109) scale(0.75)">
        <circle cx="17.6" cy="7" r="3.6" fill="#f5b52e" />
        <path d="M3.5 6.5h3.2l2.7 12.3a2 2 0 0 0 1.96 1.57h10.4a2 2 0 0 0 1.94-1.5L26.8 11H8" fill="none" stroke="#fff" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12.6" cy="25.4" r="2.4" fill="#fff" />
        <circle cx="22.2" cy="25.4" r="2.4" fill="#fff" />
      </g>
      <rect x="182" y="116" width="84" height="5" rx="2.5" fill="#ffffff" opacity="0.9" />
      <rect x="182" y="125" width="54" height="4" rx="2" fill="#a3cdb4" />

      {/* Striped awning */}
      <g>
        <path d="M78 146h264l-10 26H88z" fill="#054f31" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M${100 + i * 44} 146h22l-2 26h-22z`} fill="#ffffff" opacity="0.92" />
        ))}
        {/* Scalloped edge */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
          <circle key={i} cx={98 + i * 22.4} cy={172} r={11.2} fill={i % 2 ? "#ffffff" : "#054f31"} />
        ))}
      </g>

      {/* Window with goods */}
      <rect x="92" y="170" width="132" height="92" rx="8" fill="#dfeee5" />
      <g clipPath="url(#si-window)">
        {/* shelf */}
        <rect x="92" y="226" width="132" height="5" fill="#a3cdb4" />
        {/* phone */}
        <rect x="108" y="196" width="16" height="30" rx="3" fill="#0b0f0e" />
        <rect x="110.5" y="199" width="11" height="22" rx="1.5" fill="#a3cdb4" />
        {/* shirt */}
        <path d="M140 200l8-5h10l8 5-4 8-4-2v20h-20v-20l-4 2z" fill="#3a8a60" />
        {/* bag */}
        <rect x="178" y="206" width="26" height="20" rx="4" fill="#f5b52e" />
        <path d="M184 206v-4a7 7 0 0 1 14 0v4" fill="none" stroke="#c98a0e" strokeWidth="2.5" />
        {/* lower shelf items */}
        <rect x="104" y="238" width="22" height="18" rx="3" fill="#ffffff" />
        <rect x="132" y="242" width="30" height="14" rx="3" fill="#054f31" opacity="0.85" />
        <circle cx="186" cy="248" r="9" fill="#f5b52e" />
        <circle cx="186" cy="248" r="5" fill="none" stroke="#c98a0e" strokeWidth="2" />
        {/* glass shine */}
        <path d="M200 170l-40 92h14l40-92z" fill="#ffffff" opacity="0.35" />
      </g>

      {/* Door */}
      <rect x="240" y="180" width="88" height="112" rx="6" fill="#054f31" />
      <rect x="250" y="190" width="68" height="60" rx="4" fill="#3a8a60" opacity="0.55" />
      <circle cx="308" cy="262" r="4" fill="#f5b52e" />
      {/* OPEN tag */}
      <rect x="262" y="206" width="44" height="18" rx="9" fill="#ffffff" />
      <rect x="272" y="213" width="24" height="4" rx="2" fill="#054f31" />

      {/* Plant */}
      <rect x="54" y="262" width="22" height="30" rx="4" fill="#c98a0e" />
      <path d="M65 262c-14-8-16-26-6-34 4 10 8 16 6 34zm0 0c12-10 22-14 30-8-8 6-16 8-30 8z" fill="#3a8a60" />

      {/* Floating map pin */}
      <g className="animate-float" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        <path d="M372 52c-17 0-30 13-30 29 0 22 30 50 30 50s30-28 30-50c0-16-13-29-30-29z" fill="#ffffff" stroke="#e4e2da" strokeWidth="2" />
        <circle cx="372" cy="81" r="11" fill="#054f31" />
        <circle cx="372" cy="81" r="4.5" fill="#f5b52e" />
      </g>

      {/* Floating verified shield */}
      <g className="animate-float" style={{ animationDelay: "-3.5s", transformBox: "fill-box", transformOrigin: "center" }}>
        <circle cx="46" cy="118" r="30" fill="#ffffff" stroke="#e4e2da" strokeWidth="2" />
        <path d="M46 100l14 5v10c0 9-6 15-14 18-8-3-14-9-14-18v-10z" fill="#054f31" />
        <path d="m39 117 5 5 9-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Little stars of attention */}
      <path d="M330 28l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#f5b52e" />
      <path d="M96 62l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#a3cdb4" />
    </svg>
  );
}
