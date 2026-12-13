import { hasLook, lookStyle, runsFor, type Run } from "@/lib/rich";
import { text } from "../anchor/helpers";

/**
 * A piece of a section's words. Plain text unless the owner gave some of it a look (colour, size, weight, font).
 * It always sits in its own mark, so the editor knows these words can be formatted.
 */
export function Words({ c, k, fallback = "" }: { c: Record<string, unknown>; k: string; fallback?: string }) {
  const value = text(c, k, fallback);
  const runs = runsFor(c, k);
  return <span data-rz-words={k}>{runs ? runs.map(one) : value}</span>;
}

function one(run: Run, i: number) {
  if (!hasLook(run)) return run.t;
  return (
    <span
      key={i}
      data-rz-run=""
      data-rz-c={run.c}
      data-rz-s={run.s}
      data-rz-w={run.w}
      data-rz-f={run.f}
      data-rz-i={run.i ? "1" : undefined}
      data-rz-u={run.u ? "1" : undefined}
      style={lookStyle(run)}>
      {run.t}
    </span>
  );
}
