import { Words } from "./Words";
import "./folio.css";
import "./folio-parts.css";

/** A strip of short, true facts under the opening, like Read: online, on any phone. */
export function FactsStrip({ rows }: { rows: { label?: string; value?: string }[] }) {
  const list = rows.filter((r) => (r.label ?? "").trim() || (r.value ?? "").trim());
  if (!list.length) return null;
  return (
    <section className="fo-strip">
      <div className="an-wrap">
        <ul className="fo-strip-list" style={{ "--fo-cols": Math.min(list.length, 4) } as React.CSSProperties}>
          {list.map((r, i) => (
            <li key={i}>
              <span className="fo-strip-label">{r.label}</span>
              <span className="fo-strip-value">{r.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** What is inside the book: numbered chapters in two columns, each with a ruled line under it. */
export function ChapterList({ steps }: { steps: { title?: string; text?: string }[] }) {
  const list = steps.filter((s) => (s.title ?? "").trim());
  if (!list.length) return null;
  return (
    <ol className="fo-chapters">
      {list.map((s, i) => (
        <li key={i} className="an-rv">
          <span className="fo-num">{String(i + 1).padStart(2, "0")}</span>
          <span className="fo-ch">
            <span className="fo-ch-title"><Words c={s} k="title" /></span>
            {(s.text ?? "").trim() && <span className="fo-ch-text"><Words c={s} k="text" /></span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
