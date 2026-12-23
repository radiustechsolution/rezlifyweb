import type { CSSProperties } from "react";
import "./page-glow.css";

/** Where the small lights sit: across the page (%), down it (px), size (px). */
const SPECKS = [
  [7, 190, 5], [16, 520, 3], [27, 100, 3], [38, 840, 4], [52, 150, 3], [63, 610, 3], [74, 120, 5], [83, 450, 3],
  [93, 230, 4], [11, 900, 3], [47, 1120, 3], [69, 960, 4], [89, 760, 3], [4, 1300, 4], [95, 1220, 3],
];

/**
 * The backdrop of a guest's page: film grain, a few soft bulbs of light in the organiser's colour, and small points of
 * light. It sits behind everything, so its parent needs "relative isolate".
 */
export function PageGlow({ accent, dark }: { accent: string; dark: boolean }) {
  return (
    <div aria-hidden="true" className={dark ? "pg pg-dark" : "pg"} style={{ "--pg": accent } as CSSProperties}>
      <span className="pg-bulb pg-bulb-1" />
      <span className="pg-bulb pg-bulb-2" />
      <span className="pg-bulb pg-bulb-3" />
      {SPECKS.map(([x, y, size]) => (
        <span key={`${x}-${y}`} className="pg-speck" style={{ left: `${x}%`, top: y, width: size, height: size }} />
      ))}
    </div>
  );
}
