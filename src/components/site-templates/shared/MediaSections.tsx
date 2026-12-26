import { items, safeUrl, text } from "../anchor/helpers";
import type { PublishedSite } from "@/lib/server/sites";
import { Heading, Photo } from "./blocks";
import { SiteButton } from "./btn";
import { Episodes, TimeLeft } from "./MediaClient";

/** Audio or podcast, downloads, and a countdown. Four looks each, in the design's own colours and lettering. */

type Content = Record<string, unknown>;
type Clip = { title?: string; date?: string; length?: string; summary?: string; photo?: string; audio?: string };
export type FileRow = { group?: string; name?: string; note?: string; size?: string; file?: string };

const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;
const primary = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;

export const episodesOf = (c: Content) =>
  items<Clip>(c)
    .filter((e) => e.title && safeUrl(e.audio))
    .map((e) => ({ title: e.title ?? "", date: e.date ?? "", length: e.length ?? "", summary: e.summary ?? "", photo: safeUrl(e.photo) ?? "", audio: safeUrl(e.audio) ?? "" }));
export const filesOf = (c: Content) => items<FileRow>(c).filter((f) => f.name && safeUrl(f.file));

export function Audio({ c, variant }: { c: Content; variant: string }) {
  return (
    <>
      <Heading title={text(c, "title", "Listen")} intro={text(c, "intro")} />
      <Episodes episodes={episodesOf(c)} variant={variant} />
    </>
  );
}

const kindOf = (url: string) => {
  const end = url.split(/[?#]/)[0].match(/\.([a-z0-9]{2,4})$/i)?.[1]?.toUpperCase();
  return end && ["PDF", "DOC", "DOCX", "XLS", "XLSX", "PPT", "PPTX", "ZIP", "JPG", "PNG"].includes(end) ? end.slice(0, 3) : "FILE";
};
const about = (f: FileRow) => [f.note, f.size].filter(Boolean).join(" · ");
const open = (f: FileRow) => ({ href: safeUrl(f.file) ?? "#", target: "_blank", rel: "noopener noreferrer" });
const Arrow = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 2v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
  </svg>
);
const Kind = ({ f, big }: { f: FileRow; big?: boolean }) => (
  <span aria-hidden="true" className={`anx-file flex flex-none items-center justify-center font-bold tracking-[0.06em] ${big ? "h-[76px] w-[60px] text-[14px]" : "h-14 w-11 text-[11px]"}`} style={act}>
    {kindOf(f.file ?? "")}
  </span>
);

export function Downloads({ c, variant }: { c: Content; variant: string }) {
  const files = filesOf(c);
  const head = <Heading title={text(c, "title", "Downloads")} intro={text(c, "intro")} />;
  const row = (f: FileRow, i: number) => (
    <a key={i} {...open(f)} className="anx-row anx-get flex items-center gap-4 py-4 no-underline md:gap-6" style={{ color: "inherit" }}>
      <Kind f={f} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="an-big text-[17px] leading-snug md:text-[19px]">{f.name}</span>
        {about(f) && <span className="text-[13px] md:text-[14px]" style={muted}>{about(f)}</span>}
      </span>
      <span className="flex items-center gap-2 text-[14px] font-bold" style={act}>
        <Arrow />
        <span className="hidden md:inline">Download</span>
      </span>
    </a>
  );

  if (variant === "cards") {
    return (
      <>
        {head}
        <div className="grid gap-3 md:gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 250px), 1fr))" }}>
          {files.map((f, i) => (
            <a key={i} {...open(f)} className="anx-card anx-get an-rv flex flex-col gap-4 p-5 no-underline md:p-6" style={{ color: "inherit" }}>
              <Kind f={f} big />
              <span className="flex flex-col gap-1">
                <span className="an-big text-[19px] leading-snug">{f.name}</span>
                {about(f) && <span className="text-[14px]" style={muted}>{about(f)}</span>}
              </span>
              <span className="mt-auto flex items-center gap-2 pt-2 text-[14px] font-bold" style={act}>
                <Arrow /> Download
              </span>
            </a>
          ))}
        </div>
      </>
    );
  }

  if (variant === "groups") {
    const groups = [...new Set(files.map((f) => f.group ?? ""))];
    return (
      <>
        {head}
        <div className="flex flex-col gap-8 md:gap-12">
          {groups.map((g) => (
            <div key={g} className="grid gap-2 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10">
              <h3 className="an-big m-0 pt-4 text-[20px] leading-snug">{g || "Other files"}</h3>
              <div className="flex flex-col">{files.filter((f) => (f.group ?? "") === g).map(row)}</div>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (variant === "buttons") {
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-6 text-center">
        <div className="flex flex-col gap-2">
          <h2 className="an-big m-0 text-[clamp(30px,4.6vw,48px)] leading-[1.08]">{text(c, "title", "Downloads")}</h2>
          {text(c, "intro") && <p className="m-0 text-[16px] leading-[1.65]" style={muted}>{text(c, "intro")}</p>}
        </div>
        <div className="flex flex-col gap-3">
          {files.map((f, i) => (
            <a key={i} {...open(f)} className="anx-btn flex min-h-[60px] items-center justify-between gap-4 px-6 text-left no-underline" style={i === 0 ? primary : { color: "inherit", border: "1.5px solid var(--an-line)" }}>
              <span className="flex flex-col py-2">
                <span className="text-[16px] font-bold">{f.name}</span>
                <span className="text-[12px] opacity-75">{[kindOf(f.file ?? ""), f.size].filter(Boolean).join(" · ")}</span>
              </span>
              <Arrow />
            </a>
          ))}
        </div>
      </div>
    );
  }

  // "rows"
  return (
    <>
      {head}
      <div className="anx-card flex flex-col px-4 md:px-7">{files.map(row)}</div>
    </>
  );
}

export function Countdown({ c, variant, site, contact }: { c: Content; variant: string; site: PublishedSite; contact: string }) {
  const title = text(c, "title", "Coming soon");
  const intro = text(c, "intro");
  const endsAt = text(c, "endsAt");
  const done = text(c, "doneWords", "It has started");
  const button = (style: React.CSSProperties) =>
    text(c, "primaryLabel").trim() ? (
      <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="" fallbackHref={contact} className="anx-btn min-h-[52px] self-start px-7 text-[16px] font-bold" filled={style} />
    ) : null;
  const words = (center?: boolean) => (
    <div className={`flex flex-col gap-3 ${center ? "items-center text-center" : ""}`}>
      <h2 className="an-big m-0 text-[clamp(30px,4.6vw,52px)] leading-[1.06]">{title}</h2>
      {intro && <p className="m-0 max-w-[520px] text-[16px] leading-[1.65] opacity-80">{intro}</p>}
    </div>
  );
  const mid = "[&>a]:self-center";

  // "Over a photo" reads as the colour band until a photo is chosen.
  if (variant === "band" || (variant === "photo" && !text(c, "photo").trim())) {
    return (
      <div className={`anx-round flex flex-col items-center gap-7 px-5 py-10 md:py-16 ${mid}`} style={primary}>
        {words(true)}
        <TimeLeft endsAt={endsAt} done={done} look="row" />
        {button({ background: "var(--an-btnt)", color: "var(--an-btn)" })}
      </div>
    );
  }

  if (variant === "photo") {
    return (
      <div className="anx-round relative flex min-h-[460px] flex-col justify-end overflow-hidden text-white md:min-h-[560px]">
        <Photo src={c.photo} label="countdown" quiet className="absolute inset-0 size-full" />
        <div className="anx-shade relative flex flex-col gap-6 p-6 pt-32 md:p-12 md:pt-48">
          {words()}
          <TimeLeft endsAt={endsAt} done={done} look="row" />
          {button({ background: "#fff", color: "#111" })}
        </div>
      </div>
    );
  }

  if (variant === "days") {
    return (
      <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-16">
        <TimeLeft endsAt={endsAt} done={done} look="days" />
        <div className="flex flex-col gap-6">
          {words()}
          {button(primary)}
        </div>
      </div>
    );
  }

  // "boxes"
  return (
    <div className={`flex flex-col items-center gap-7 ${mid}`}>
      {words(true)}
      <TimeLeft endsAt={endsAt} done={done} look="boxes" />
      {button(primary)}
    </div>
  );
}
