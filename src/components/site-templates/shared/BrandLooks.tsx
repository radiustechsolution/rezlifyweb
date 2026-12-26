import { Heading } from "./blocks";
import { safeUrl, text } from "../anchor/helpers";
import "./any.css";

/** Three more ways to show the brands or partners a business works with: one line, moving, or beside the title. */

type Brand = { name?: string; photo?: string };

const muted = { color: "var(--an-mu)" } as const;
const line = { borderColor: "var(--an-line)" } as const;

function Mark({ b }: { b: Brand }) {
  const url = safeUrl(b.photo);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={b.name ?? ""} loading="lazy" className="max-h-[36px] max-w-[140px] object-contain md:max-h-[44px] md:max-w-[170px]" />
  ) : (
    <span className="an-big whitespace-nowrap text-[17px] md:text-[19px]">{b.name}</span>
  );
}

export function BrandLooks({ c, brands, look }: { c: Record<string, unknown>; brands: Brand[]; look: "strip" | "moving" | "beside" }) {
  const intro = text(c, "intro");

  if (look === "strip") {
    const title = text(c, "title");
    return (
      <div className="anx">
        <div className="an-rv flex flex-wrap items-center justify-center gap-x-10 gap-y-5 border-b pb-8 md:justify-between" style={line}>
          {title && <p className="m-0 w-full text-center text-[15px] font-semibold md:w-auto md:text-left">{title}</p>}
          <ul className="m-0 flex flex-1 basis-full list-none flex-wrap items-center justify-center gap-x-8 gap-y-4 p-0 md:basis-[420px] md:justify-around">
            {brands.map((b, i) => (
              <li key={i} className="flex min-h-9 items-center">
                <Mark b={b} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (look === "moving") {
    // With only a few brands the row is filled by showing them again.
    const times = Math.ceil(8 / brands.length);
    const row = Array.from({ length: times }, (_, t) => brands.map((b) => ({ b, again: t > 0 }))).flat();
    const run = (copy: boolean) => (
      <ul className="anx-brands-run" aria-hidden={copy || undefined}>
        {row.map(({ b, again }, i) => (
          <li key={i} data-again={again || undefined} className="anx-btn anx-card anx-brand">
            <Mark b={b} />
          </li>
        ))}
      </ul>
    );
    return (
      <div className="anx">
        <Heading title={text(c, "title", "Brands we sell")} intro={intro} center />
        <div className="anx-ticker anx-fade">
          <div className="anx-track" style={{ animationDuration: `${row.length * 3.5}s` }}>
            {run(false)}
            {run(true)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="anx">
      <div className="an-rv grid items-center gap-7 md:grid-cols-[5fr_7fr] md:gap-14">
        <div>
          <h2 className="an-big m-0 text-[clamp(30px,4vw,48px)] leading-[1.06]">{text(c, "title", "Brands we sell")}</h2>
          {intro && <p className="m-0 mt-3 max-w-[420px] text-[15px] leading-[1.6] md:text-[17px]" style={muted}>{intro}</p>}
        </div>
        <ul className="anx-card anx-cells">
          {brands.map((b, i) => (
            <li key={i}>
              <Mark b={b} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
