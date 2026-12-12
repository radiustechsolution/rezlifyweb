import { Icon, isIconKey } from "../shared/icons";

export type Step = { icon?: string; title?: string; text?: string };

const muted = { color: "var(--an-mu)" } as const;
const tone = (i: number) => (i % 2 ? "var(--hr-acc2)" : "var(--hr-acc)");

function Badge({ s, i, size = 44, icon = 22 }: { s: Step; i: number; size?: number; icon?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size, background: "var(--an-card2)", color: tone(i) }}>
      {isIconKey(s.icon) ? <Icon name={s.icon} size={icon} /> : <span className="text-base font-extrabold">{i + 1}</span>}
    </span>
  );
}

/** The other looks of Start here: three small columns, a row that slides sideways, and a numbered list. */
export function StartLayout({ steps, layout, rail }: { steps: Step[]; layout: string; rail: boolean }) {
  if (layout === "compact") {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {steps.map((s, i) => (
          <div key={i} className="hr-card hr-lift an-rv flex flex-col items-center gap-2.5 p-5 text-center">
            <Badge s={s} i={i} size={40} icon={20} />
            <div className="text-base font-bold leading-[1.25]">{s.title}</div>
            {s.text && <div className="text-[13px] leading-[1.45]" style={muted}>{s.text}</div>}
          </div>
        ))}
      </div>
    );
  }

  if (layout === "row") {
    return (
      <div className={rail ? "-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 md:-mx-8 md:px-8" : "grid gap-4 md:grid-cols-2 lg:grid-cols-3"} style={rail ? { scrollbarWidth: "thin" } : undefined}>
        {steps.map((s, i) => (
          <div key={i} className={`hr-card an-rv flex flex-col gap-3 p-6 ${rail ? "w-[260px] shrink-0 snap-start md:w-[300px]" : ""}`}>
            <Badge s={s} i={i} />
            <div className="text-xl font-bold leading-[1.2]">{s.title}</div>
            {s.text && <div className="text-[15px] leading-[1.5]" style={muted}>{s.text}</div>}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[760px]">
      {steps.map((s, i) => (
        <div key={i} className="an-rv flex items-center gap-4 border-t py-5 md:gap-6 md:py-6" style={{ borderColor: "var(--an-line)", ...(i === steps.length - 1 ? { borderBottom: "1px solid var(--an-line)" } : null) }}>
          <span className="w-8 shrink-0 text-sm font-extrabold tabular-nums" style={{ color: tone(i) }}>{String(i + 1).padStart(2, "0")}</span>
          <div className="min-w-0 flex-1">
            <div className="text-lg font-bold leading-[1.25] md:text-xl">{s.title}</div>
            {s.text && <div className="mt-1 text-[15px] leading-[1.5]" style={muted}>{s.text}</div>}
          </div>
          <span className="hidden shrink-0 sm:flex"><Badge s={s} i={i} size={40} icon={20} /></span>
        </div>
      ))}
    </div>
  );
}
