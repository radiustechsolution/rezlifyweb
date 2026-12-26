import { items, safeUrl, text } from "../anchor/helpers";
import { Heading, Photo } from "./blocks";
import { CompareSlider, CompareSwitch } from "./CompareClient";
import { ProjectFilter } from "./ProjectFilter";
import { Reader, type Story } from "./Reader";

/** Listings, history timeline, and before and after. Four looks each, in the design's own colours and lettering. */

type Content = Record<string, unknown>;
export type Listing = { name?: string; price?: string; place?: string; status?: string; details?: string; body?: string; photo?: string };
export type Moment = { year?: string; title?: string; text?: string; photo?: string };
export type Change = { name?: string; text?: string; before?: string; after?: string };

const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;
const primary = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const columns = (min: number) => ({ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${min}px), 1fr))` });

export const listingsOf = (c: Content) => items<Listing>(c).filter((l) => l.name);
export const momentsOf = (c: Content) => items<Moment>(c).filter((m) => m.title || m.text);
export const changesOf = (c: Content) => items<Change>(c).filter((x) => safeUrl(x.before) && safeUrl(x.after));

const gone = (l: Listing) => /\b(sold|taken|rented)\b/i.test(l.status ?? "");
type Ask = (name: string) => string;
/** A link to another website opens beside this one. */
const away = (href: string) => (/^https?:/.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {});
const factsOf = (l: Listing) => (l.details ?? "").split(",").map((d) => d.trim()).filter(Boolean);
const storyOfListing = (l: Listing, i: number, ask: Ask): Story => ({
  id: `list-${(l.name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || i}`,
  title: l.name ?? "",
  meta: [l.status, l.price, l.place].filter(Boolean).join(" · "),
  photo: safeUrl(l.photo) ?? undefined,
  body: [factsOf(l).join(" · "), l.body].filter(Boolean).join("\n\n"),
  link: gone(l) ? undefined : ask(l.name ?? ""),
  linkWords: "Ask about this",
});

const Facts = ({ l }: { l: Listing }) =>
  factsOf(l).length ? (
    <span className="flex flex-wrap gap-1.5">
      {factsOf(l).map((f) => (
        <span key={f} className="anx-tag px-2.5 py-1 text-[12px] font-bold" style={muted}>{f}</span>
      ))}
    </span>
  ) : null;

const Badge = ({ l }: { l: Listing }) => (l.status ? <span className="anx-badge absolute left-3 top-3 px-3 py-1.5 text-[12px] font-bold">{l.status}</span> : null);

const Actions = ({ l, i, ask }: { l: Listing; i: number; ask: Ask }) => (
  <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
    {!gone(l) && (
      <a href={ask(l.name ?? "")} {...away(ask(l.name ?? ""))} className="anx-btn inline-flex min-h-[44px] items-center px-5 text-[14px] font-bold no-underline" style={primary}>
        Ask about this
      </a>
    )}
    <Reader story={storyOfListing(l, i, ask)} className="min-h-[44px]">
      <span className="anx-more text-[14px] font-bold" style={act}>See details <span aria-hidden="true">→</span></span>
    </Reader>
  </span>
);

export function Listings({ c, variant, ask }: { c: Content; variant: string; ask: Ask }) {
  const list = listingsOf(c);
  const head = <Heading title={text(c, "title", "Available now")} intro={text(c, "intro")} />;

  const card = (l: Listing, i: number) => (
    <article className="anx-card an-rv flex w-full flex-col overflow-hidden">
      {safeUrl(l.photo) && (
        <div className="relative">
          <Photo src={l.photo} label={l.name ?? "listing"} className={`aspect-[4/3] w-full ${gone(l) ? "anx-gone" : ""}`} />
          <Badge l={l} />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2.5 p-5">
        {l.price && <span className="an-big text-[26px] leading-none" style={act}>{l.price}</span>}
        <h3 className="an-big m-0 text-[19px] leading-snug">{l.name}</h3>
        <span className="text-[14px]" style={muted}>{[safeUrl(l.photo) ? "" : l.status, l.place].filter(Boolean).join(" · ")}</span>
        <Facts l={l} />
        <span className="mt-auto pt-3"><Actions l={l} i={i} ask={ask} /></span>
      </div>
    </article>
  );

  if (variant === "rows") {
    return (
      <>
        {head}
        <div className="flex flex-col gap-4 md:gap-5">
          {list.map((l, i) => (
            <article key={i} className={`anx-card an-rv grid gap-4 overflow-hidden p-3 md:gap-8 ${safeUrl(l.photo) ? "md:grid-cols-[340px_minmax(0,1fr)]" : ""}`}>
              {safeUrl(l.photo) && (
                <div className="relative">
                  <Photo src={l.photo} label={l.name ?? "listing"} className={`anx-inside aspect-[4/3] w-full overflow-hidden md:h-full ${gone(l) ? "anx-gone" : ""}`} />
                  <Badge l={l} />
                </div>
              )}
              <div className="flex flex-col justify-center gap-3 px-2 pb-3 md:py-4 md:pr-6">
                <div className="flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between md:gap-6">
                  <h3 className="an-big m-0 text-[clamp(21px,2.4vw,28px)] leading-tight">{l.name}</h3>
                  {l.price && <span className="an-big whitespace-nowrap text-[24px]" style={act}>{l.price}</span>}
                </div>
                <span className="text-[14px]" style={muted}>{l.place}</span>
                {l.body && <p className="m-0 line-clamp-2 max-w-[640px] text-[15px] leading-[1.65]" style={muted}>{l.body}</p>}
                <Facts l={l} />
                <span className="pt-2"><Actions l={l} i={i} ask={ask} /></span>
              </div>
            </article>
          ))}
        </div>
      </>
    );
  }

  if (variant === "filter") {
    const kinds = [...new Set(list.map((l) => l.status ?? "").filter(Boolean))];
    return (
      <>
        {head}
        <ProjectFilter
          kinds={kinds}
          cards={list.map((l, i) => ({
            kind: l.status ?? "",
            node: (
              <article className="an-rv flex w-full flex-col">
                <Reader story={storyOfListing(l, i, ask)} className="flex w-full flex-col gap-3">
                  <span className="relative block">
                    <Photo src={l.photo} label={l.name ?? "listing"} quiet className={`anx-round aspect-[4/5] w-full overflow-hidden ${gone(l) ? "anx-gone" : ""}`} />
                    <Badge l={l} />
                    {l.price && <span className="anx-badge an-big absolute bottom-3 left-3 px-4 py-2 text-[18px]">{l.price}</span>}
                  </span>
                  <span className="flex flex-col gap-1 px-1">
                    <span className="an-big text-[19px] leading-snug">{l.name}</span>
                    <span className="text-[14px]" style={muted}>{[l.place, ...factsOf(l).slice(0, 2)].filter(Boolean).join(" · ")}</span>
                  </span>
                </Reader>
              </article>
            ),
          }))}
        />
      </>
    );
  }

  if (variant === "sheet") {
    return (
      <>
        {head}
        <div className="anx-card flex flex-col px-4 md:px-7">
          {list.map((l, i) => (
            <div key={i} className="anx-row">
              <Reader story={storyOfListing(l, i, ask)} className="an-rv flex w-full items-center gap-4 py-4 md:gap-6 md:py-5">
                {safeUrl(l.photo) && <Photo src={l.photo} label={l.name ?? "listing"} className={`anx-thumb size-[72px] flex-none md:h-[84px] md:w-[112px] ${gone(l) ? "anx-gone" : ""}`} />}
                <span className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-center md:justify-between md:gap-8">
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="an-big text-[18px] leading-snug md:text-[21px]">{l.name}</span>
                    <span className="text-[13px] md:text-[14px]" style={muted}>
                      {l.status && <span className="md:hidden">{l.status} · </span>}
                      {[l.place, ...factsOf(l).slice(0, 2)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="flex flex-none items-baseline gap-3 md:flex-col md:items-end md:gap-1">
                    <span className="an-big whitespace-nowrap text-[18px] md:text-[22px]" style={act}>{l.price}</span>
                    <span className="hidden text-[12px] font-bold uppercase tracking-[0.1em] md:block" style={muted}>{l.status}</span>
                  </span>
                </span>
                <span aria-hidden="true" className="hidden text-[18px] md:block" style={act}>→</span>
              </Reader>
            </div>
          ))}
        </div>
      </>
    );
  }

  // "cards"
  return (
    <>
      {head}
      <div className="grid gap-4 md:gap-6" style={columns(270)}>
        {list.map((l, i) => (
          <div key={i} className="flex">{card(l, i)}</div>
        ))}
      </div>
    </>
  );
}

export function Timeline({ c, variant }: { c: Content; variant: string }) {
  const moments = momentsOf(c);
  const head = <Heading title={text(c, "title", "Our story")} intro={text(c, "intro")} />;
  const words = (m: Moment, big = false) => (
    <span className="flex flex-col gap-2">
      <h3 className={`an-big m-0 leading-tight ${big ? "text-[clamp(21px,2.6vw,30px)]" : "text-[20px]"}`}>{m.title}</h3>
      {m.text && <p className="m-0 text-[15px] leading-[1.7]" style={muted}>{m.text}</p>}
    </span>
  );
  const picture = (m: Moment, className: string) => (safeUrl(m.photo) ? <Photo src={m.photo} label={m.title ?? "moment"} className={className} /> : null);

  if (variant === "zigzag") {
    return (
      <>
        {head}
        <ol className="anx-spine relative m-0 flex list-none flex-col gap-8 p-0 md:gap-4">
          {moments.map((m, i) => (
            <li key={i} className={`an-rv relative pl-9 md:w-1/2 md:pl-0 ${i % 2 ? "md:ml-auto md:pl-12" : "md:pr-12"}`}>
              <span aria-hidden="true" className={`anx-node absolute top-6 ${i % 2 ? "anx-node-right" : "anx-node-left"}`} />
              <div className="anx-card flex flex-col gap-3 p-5 md:p-6">
                <span className="an-big text-[30px] leading-none" style={act}>{m.year}</span>
                {words(m)}
                {picture(m, "anx-inside aspect-[16/9] w-full overflow-hidden")}
              </div>
            </li>
          ))}
        </ol>
      </>
    );
  }

  if (variant === "strip") {
    return (
      <>
        {head}
        <ol className="anx-strip m-0 flex list-none gap-4 overflow-x-auto p-0 pb-4 md:gap-6" tabIndex={0} aria-label={text(c, "title", "Our story")}>
          {moments.map((m, i) => (
            <li key={i} className="flex w-[78%] max-w-[320px] flex-none snap-start flex-col gap-3">
              <span className="an-big text-[36px] leading-none" style={act}>{m.year}</span>
              <span aria-hidden="true" className="anx-tick relative" />
              {picture(m, "anx-round aspect-[4/3] w-full overflow-hidden")}
              {words(m)}
            </li>
          ))}
        </ol>
      </>
    );
  }

  if (variant === "years") {
    return (
      <>
        {head}
        <ol className="m-0 flex list-none flex-col p-0">
          {moments.map((m, i) => (
            <li key={i} className="anx-row an-rv grid gap-3 py-7 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)_220px] md:items-center md:gap-10 md:py-10">
              <span className="an-big text-[clamp(44px,7vw,84px)] leading-none" style={act}>{m.year}</span>
              {words(m, true)}
              {picture(m, "anx-round aspect-[4/3] w-full overflow-hidden")}
            </li>
          ))}
        </ol>
      </>
    );
  }

  // "line": one line down the side.
  return (
    <>
      {head}
      <ol className="anx-rail relative m-0 mx-auto flex w-full max-w-[900px] list-none flex-col gap-9 p-0 md:gap-12">
        {moments.map((m, i) => (
          <li key={i} className="an-rv relative flex flex-col gap-3 pl-9 md:flex-row md:items-start md:gap-8 md:pl-12">
            <span aria-hidden="true" className="anx-node absolute left-0 top-1.5" />
            <span className="an-big w-[92px] flex-none text-[24px] leading-none md:pt-0.5" style={act}>{m.year}</span>
            <span className="flex-1">{words(m)}</span>
            {picture(m, "anx-inside aspect-[4/3] w-full flex-none overflow-hidden md:w-[200px]")}
          </li>
        ))}
      </ol>
    </>
  );
}

export function BeforeAfter({ c, variant }: { c: Content; variant: string }) {
  const list = changesOf(c);
  const head = <Heading title={text(c, "title", "Before and after")} intro={text(c, "intro")} />;
  const pair = (x: Change) => ({ before: safeUrl(x.before) ?? "", after: safeUrl(x.after) ?? "", name: x.name || "Our work" });
  const words = (x: Change) =>
    x.name || x.text ? (
      <span className="flex flex-col gap-1.5">
        {x.name && <h3 className="an-big m-0 text-[20px] leading-snug">{x.name}</h3>}
        {x.text && <p className="m-0 text-[15px] leading-[1.65]" style={muted}>{x.text}</p>}
      </span>
    ) : null;
  const two = list.length > 1 ? "md:grid-cols-2" : "mx-auto max-w-[860px]";

  if (variant === "pair") {
    return (
      <>
        {head}
        <div className="flex flex-col gap-10 md:gap-14">
          {list.map((x, i) => (
            <figure key={i} className="an-rv m-0 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-2 md:gap-5">
                {(["before", "after"] as const).map((k) => (
                  <div key={k} className="relative">
                    <Photo src={x[k]} label={k} className="anx-round aspect-[3/4] w-full overflow-hidden md:aspect-[4/3]" />
                    <span className="anx-badge absolute left-2 top-2 px-3 py-1.5 text-[12px] font-bold capitalize md:left-3 md:top-3">{k}</span>
                  </div>
                ))}
              </div>
              <figcaption>{words(x)}</figcaption>
            </figure>
          ))}
        </div>
      </>
    );
  }

  if (variant === "switch") {
    return (
      <>
        {head}
        <div className={`grid gap-8 ${two}`}>
          {list.map((x, i) => (
            <div key={i} className="an-rv flex flex-col gap-4">
              <CompareSwitch {...pair(x)} />
              <span className="text-center">{words(x)}</span>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (variant === "inset") {
    return (
      <>
        {head}
        <div className="flex flex-col gap-14 md:gap-24">
          {list.map((x, i) => (
            <div key={i} className="an-rv grid items-center gap-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-16">
              <div className={`relative pb-10 ${i % 2 ? "md:order-2" : ""}`}>
                <Photo src={x.after} label="after" className="anx-round aspect-[4/3] w-full overflow-hidden" />
                <span className="anx-badge absolute right-3 top-3 px-3 py-1.5 text-[12px] font-bold">After</span>
                <div className={`anx-small absolute bottom-0 w-[42%] ${i % 2 ? "right-3" : "left-3"}`}>
                  <Photo src={x.before} label="before" className="aspect-[4/3] w-full" />
                  <span className="anx-badge absolute left-2 top-2 px-2.5 py-1 text-[11px] font-bold">Before</span>
                </div>
              </div>
              {words(x)}
            </div>
          ))}
        </div>
      </>
    );
  }

  // "slider": drag to compare.
  return (
    <>
      {head}
      <div className={`grid gap-8 ${two}`}>
        {list.map((x, i) => (
          <div key={i} className="an-rv flex flex-col gap-4">
            <CompareSlider {...pair(x)} />
            {words(x)}
          </div>
        ))}
      </div>
    </>
  );
}
