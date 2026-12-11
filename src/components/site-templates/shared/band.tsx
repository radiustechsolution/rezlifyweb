import type { ReactNode } from "react";

/** Whether a section stretches its background from one edge of the screen to the other. It stays in a box unless the owner chose edge to edge. */
export const bandEdge = (c: Record<string, unknown>): boolean => c.width === "edge";

/** A soft band behind a section, from screen edge to screen edge. The content inside stays in the page column. */
export function ContactBand({ c, children }: { c: Record<string, unknown>; children: ReactNode }) {
  if (!bandEdge(c)) return <>{children}</>;
  return (
    <div className="an-bleed" style={{ background: "var(--an-card2)" }}>
      <div className="mx-auto w-full max-w-[1232px] px-3 py-10 md:px-6 md:py-16">{children}</div>
    </div>
  );
}
