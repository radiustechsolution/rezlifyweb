"use client";

/** Christmas decorations, from 1 December to 6 January. */
export function inSeason(now = new Date()) {
  return now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
}

// Fixed places for the flakes: left %, size, seconds to fall, head start.
const FLAKES = Array.from({ length: 26 }, (_, i) => [(i * 37 + 5) % 100, 10 + ((i * 7) % 5) * 3, 14 + ((i * 11) % 7) * 2, -((i * 53) % 23)]);

export function Flakes() {
  return (
    <div className="flakes" aria-hidden="true">
      {FLAKES.map(([left, size, time, delay], i) => (
        <span key={i} style={{ left: `${left}%`, fontSize: size, animationDuration: `${time}s`, animationDelay: `${delay}s` }}>
          &#10052;&#65038;
        </span>
      ))}
    </div>
  );
}

/** Snow resting on the message box. */
export function OnTheBox() {
  const heap = "M0 14C6 12 9 6 17 7C22 1 33 0 39 5C46 2 55 3 58 8C66 5 75 8 80 11C88 10 94 12 100 14L92 16L86 14L80 18L74 14L34 14L28 17L22 14Z";
  return (
    <div className="onbox" aria-hidden="true">
      {["a", "b", "c"].map((k) => (
        <svg key={k} className={`heap ${k}`} viewBox="0 0 100 20" preserveAspectRatio="none">
          <path d={heap} fill="#fff" stroke="#cfdaee" vectorEffect="non-scaling-stroke" />
        </svg>
      ))}
    </div>
  );
}
