import type { ReactNode } from "react";
import "./hero-width.css";

/** Whether a photo hero runs from one edge of the screen to the other. It does unless the owner chose to keep it in a box. */
export const heroEdge = (c: Record<string, unknown>): boolean => c.width !== "boxed";

/** The words of an edge-to-edge hero: kept in the page column, lined up with the logo and the page below. */
export function EdgeInner({ edge, children }: { edge: boolean; children: ReactNode }) {
  if (!edge) return <>{children}</>;
  return <div className="an-edge-in relative z-[1] mx-auto flex w-full max-w-[1232px] px-3 md:px-6">{children}</div>;
}
