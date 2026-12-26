import { items, safeUrl, text } from "../anchor/helpers";
import { Heading, Photo } from "./blocks";
import { ProjectFilter } from "./ProjectFilter";
import { Reader, type Story } from "./Reader";

/** Blog or news, projects, and policy pages. Four looks each, in the design's own colours and lettering. */

type Content = Record<string, unknown>;
export type Post = { title?: string; date?: string; tag?: string; summary?: string; body?: string; photo?: string };
export type Project = { name?: string; kind?: string; year?: string; client?: string; summary?: string; body?: string; photo?: string; website?: string };
export type Point = { heading?: string; text?: string };

const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;
const columns = (min: number) => ({ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${min}px), 1fr))` });

export const postsOf = (c: Content) => items<Post>(c).filter((p) => p.title);
export const projectsOf = (c: Content) => items<Project>(c).filter((p) => p.name);
export const pointsOf = (c: Content) => items<Point>(c).filter((p) => p.text);

const slug = (words: string, i: number) => `read-${words.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || i}`;
const short = (words: string, most = 140) => (words.length > most ? `${words.slice(0, most).replace(/\s+\S*$/, "")}…` : words);
const teaser = (summary?: string, body?: string) => summary || short(body ?? "");

const storyOfPost = (p: Post, i: number): Story => ({ id: slug(p.title ?? "", i), title: p.title ?? "", meta: [p.tag, p.date].filter(Boolean).join(" · "), photo: safeUrl(p.photo) ?? undefined, body: p.body || p.summary || "" });
const storyOfProject = (p: Project, i: number): Story => ({ id: slug(p.name ?? "", i), title: p.name ?? "", meta: [p.kind, p.client, p.year].filter(Boolean).join(" · "), photo: safeUrl(p.photo) ?? undefined, body: p.body || p.summary || "", link: safeUrl(p.website) ?? undefined, linkWords: "See it live" });

const Meta = ({ words }: { words: string }) => (words ? <span className="text-[12px] font-bold uppercase tracking-[0.12em]" style={act}>{words}</span> : null);
const More = ({ words = "Read more" }: { words?: string }) => (
  <span className="anx-more text-[14px] font-bold" style={act}>
    {words} <span aria-hidden="true">→</span>
  </span>
);

export function News({ c, variant }: { c: Content; variant: string }) {
  const posts = postsOf(c);
  const head = <Heading title={text(c, "title", "News")} intro={text(c, "intro")} />;
  const when = (p: Post) => [p.tag, p.date].filter(Boolean).join(" · ");

  if (variant === "lead") {
    const [first, ...rest] = posts;
    return (
      <>
        {head}
        <div className="grid gap-6 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-10">
          <Reader story={storyOfPost(first, 0)} className="an-rv flex flex-col gap-3 self-start">
            {safeUrl(first.photo) && <Photo src={first.photo} label={first.title ?? "post"} className="anx-round aspect-[16/10] w-full overflow-hidden" />}
            <Meta words={when(first)} />
            <span className="an-big text-[clamp(24px,3vw,36px)] leading-[1.1]">{first.title}</span>
            <span className="text-[16px] leading-[1.65]" style={muted}>{teaser(first.summary, first.body)}</span>
            <More />
          </Reader>
          <div className="flex flex-col">
            {rest.slice(0, 5).map((p, i) => (
              <div key={i} className="anx-row py-4 first:pt-0">
                <Reader story={storyOfPost(p, i + 1)} className="an-rv flex w-full items-start gap-4">
                  {safeUrl(p.photo) && <Photo src={p.photo} label={p.title ?? "post"} className="anx-thumb size-[84px] flex-none" />}
                  <span className="flex min-w-0 flex-col gap-1.5">
                    <Meta words={when(p)} />
                    <span className="an-big text-[18px] leading-snug">{p.title}</span>
                  </span>
                </Reader>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }

  if (variant === "list") {
    return (
      <>
        {head}
        <div className="flex flex-col">
          {posts.map((p, i) => (
            <div key={i} className="anx-row py-6 md:py-8">
              <Reader story={storyOfPost(p, i)} className="an-rv grid w-full gap-3 md:grid-cols-[150px_minmax(0,1fr)_190px] md:items-center md:gap-8">
                <span className="text-[14px] font-bold" style={muted}>{p.date}</span>
                <span className="flex flex-col gap-2">
                  <Meta words={p.tag ?? ""} />
                  <span className="an-big text-[clamp(21px,2.4vw,28px)] leading-[1.15]">{p.title}</span>
                  <span className="max-w-[560px] text-[15px] leading-[1.65]" style={muted}>{teaser(p.summary, p.body)}</span>
                </span>
                {safeUrl(p.photo) && <Photo src={p.photo} label={p.title ?? "post"} className="anx-thumb hidden aspect-[4/3] w-full md:block" />}
              </Reader>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (variant === "notices") {
    return (
      <>
        {head}
        <div className="grid gap-3 md:gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 440px), 1fr))" }}>
          {posts.map((p, i) => (
            <div key={i} className="anx-card an-rv flex">
              <Reader story={storyOfPost(p, i)} className="flex w-full flex-col gap-2.5 p-6">
                <span className="flex items-center gap-3">
                  <span aria-hidden="true" className="anx-pin" />
                  <Meta words={when(p)} />
                </span>
                <span className="an-big text-[20px] leading-snug">{p.title}</span>
                <span className="text-[15px] leading-[1.65]" style={muted}>{teaser(p.summary, p.body)}</span>
              </Reader>
            </div>
          ))}
        </div>
      </>
    );
  }

  // "cards": a photo card for each post.
  return (
    <>
      {head}
      <div className="grid gap-4 md:gap-6" style={columns(270)}>
        {posts.map((p, i) => (
          <article key={i} className="anx-card an-rv flex overflow-hidden">
            <Reader story={storyOfPost(p, i)} className="flex w-full flex-col">
              {safeUrl(p.photo) && <Photo src={p.photo} label={p.title ?? "post"} className="aspect-[16/10] w-full" />}
              <span className="flex flex-1 flex-col gap-2.5 p-5 md:p-6">
                <Meta words={when(p)} />
                <span className="an-big text-[21px] leading-snug">{p.title}</span>
                <span className="text-[15px] leading-[1.65]" style={muted}>{teaser(p.summary, p.body)}</span>
                <span className="mt-auto pt-2"><More /></span>
              </span>
            </Reader>
          </article>
        ))}
      </div>
    </>
  );
}

export function Projects({ c, variant }: { c: Content; variant: string }) {
  const projects = projectsOf(c);
  const head = <Heading title={text(c, "title", "Our work")} intro={text(c, "intro")} />;

  if (variant === "rows") {
    return (
      <>
        {head}
        <div className="flex flex-col gap-10 md:gap-20">
          {projects.map((p, i) => (
            <div key={i} className={`an-rv grid items-center gap-5 md:gap-14 ${safeUrl(p.photo) ? "md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" : ""}`}>
              {safeUrl(p.photo) && <Photo src={p.photo} label={p.name ?? "project"} className={`anx-round aspect-[16/11] w-full overflow-hidden ${i % 2 ? "md:order-2" : ""}`} />}
              <div className="flex flex-col gap-4">
                <Meta words={p.kind ?? ""} />
                <h3 className="an-big m-0 text-[clamp(26px,3.4vw,42px)] leading-[1.08]">{p.name}</h3>
                <p className="m-0 text-[16px] leading-[1.7]" style={muted}>{teaser(p.summary, p.body)}</p>
                {(p.client || p.year) && (
                  <dl className="anx-facts m-0 flex gap-10 py-4">
                    {[["For", p.client], ["Year", p.year]].filter(([, v]) => v).map(([k, v]) => (
                      <div key={k} className="flex flex-col gap-0.5">
                        <dt className="m-0 text-[12px] font-bold uppercase tracking-[0.12em]" style={muted}>{k}</dt>
                        <dd className="m-0 text-[15px] font-bold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <Reader story={storyOfProject(p, i)} className="self-start"><More words="Read the story" /></Reader>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (variant === "filter") {
    const kinds = [...new Set(projects.map((p) => p.kind ?? "").filter(Boolean))];
    return (
      <>
        {head}
        <ProjectFilter
          kinds={kinds}
          cards={projects.map((p, i) => ({
            kind: p.kind ?? "",
            node: (
              <article className="anx-card an-rv flex w-full p-3">
                <Reader story={storyOfProject(p, i)} className="flex w-full flex-col gap-3">
                  {safeUrl(p.photo) && <Photo src={p.photo} label={p.name ?? "project"} className="anx-inside aspect-[4/3] w-full overflow-hidden" />}
                  <span className="flex flex-col gap-1.5 px-2 pb-2">
                    <Meta words={[p.kind, p.year].filter(Boolean).join(" · ")} />
                    <span className="an-big text-[20px] leading-snug">{p.name}</span>
                    <span className="text-[14px] leading-[1.6]" style={muted}>{short(teaser(p.summary, p.body), 90)}</span>
                  </span>
                </Reader>
              </article>
            ),
          }))}
        />
      </>
    );
  }

  if (variant === "index") {
    return (
      <>
        {head}
        <div className="flex flex-col">
          {projects.map((p, i) => (
            <div key={i} className="anx-row">
              <Reader story={storyOfProject(p, i)} className="anx-index an-rv flex w-full items-center gap-4 py-5 md:gap-8 md:py-7">
                <span className="w-8 flex-none text-[13px] font-bold tracking-[0.14em]" style={act}>{String(i + 1).padStart(2, "0")}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-8">
                  <span className="an-big text-[clamp(22px,3.4vw,44px)] leading-[1.1]">{p.name}</span>
                  <span className="text-[14px] font-bold" style={muted}>{[p.kind, p.year].filter(Boolean).join(" · ")}</span>
                </span>
                {safeUrl(p.photo) && <Photo src={p.photo} label={p.name ?? "project"} className="anx-thumb aspect-[4/3] w-[76px] flex-none md:w-[140px]" />}
              </Reader>
            </div>
          ))}
        </div>
      </>
    );
  }

  // "tiles": big photos with the words over them.
  return (
    <>
      {head}
      <div className="grid gap-3 md:grid-cols-2 md:gap-5">
        {projects.map((p, i) => (
          <article key={i} className={`anx-round anx-tile an-rv relative flex overflow-hidden ${projects.length % 2 && i === 0 ? "md:col-span-2" : ""}`}>
            <Reader story={storyOfProject(p, i)} className="relative flex min-h-[300px] w-full flex-col justify-end md:min-h-[420px]">
              <Photo src={p.photo} label={p.name ?? "project"} quiet className="absolute inset-0 size-full" />
              <span className="anx-shade relative flex flex-col gap-1.5 p-6 pt-20 text-white md:p-8 md:pt-28">
                <span className="text-[12px] font-bold uppercase tracking-[0.12em] opacity-85">{[p.kind, p.year].filter(Boolean).join(" · ")}</span>
                <span className="an-big text-[clamp(23px,2.8vw,36px)] leading-[1.1]">{p.name}</span>
                <span className="max-w-[520px] text-[14px] leading-[1.55] opacity-90">{short(teaser(p.summary, p.body), 100)}</span>
              </span>
            </Reader>
          </article>
        ))}
      </div>
    </>
  );
}

export function Policy({ c, variant, id }: { c: Content; variant: string; id: number }) {
  const points = pointsOf(c);
  const title = text(c, "title", "Privacy policy");
  const intro = text(c, "intro");
  const updated = text(c, "updated");
  const anchor = (i: number) => `policy-${id}-${i + 1}`;
  const top = (
    <div className="flex flex-col gap-3">
      <h2 className="an-big m-0 text-[clamp(30px,4.6vw,50px)] leading-[1.06]">{title}</h2>
      {updated && <p className="m-0 text-[13px] font-bold uppercase tracking-[0.12em]" style={act}>Last updated {updated}</p>}
      {intro && <p className="m-0 max-w-[640px] text-[16px] leading-[1.7]" style={muted}>{intro}</p>}
    </div>
  );
  const body = (words?: string) => <p className="m-0 whitespace-pre-line text-[16px] leading-[1.75]" style={muted}>{words}</p>;

  if (variant === "contents") {
    return (
      <div className="flex flex-col gap-8">
        {top}
        <div className="grid gap-8 md:grid-cols-[240px_minmax(0,1fr)] md:gap-14">
          <nav aria-label={`${title}: contents`} className="anx-card anx-contents self-start p-4 md:sticky md:top-24">
            {points.map((p, i) => (
              <a key={i} href={`#${anchor(i)}`} className="block px-2 py-2 text-[14px] font-bold no-underline" style={{ color: "inherit" }}>
                {p.heading}
              </a>
            ))}
          </nav>
          <div className="flex flex-col gap-9">
            {points.map((p, i) => (
              <section key={i} id={anchor(i)} className="flex scroll-mt-24 flex-col gap-3">
                <h3 className="an-big m-0 text-[22px] leading-tight">{p.heading}</h3>
                {body(p.text)}
              </section>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "folds") {
    return (
      <div className="mx-auto flex max-w-[820px] flex-col gap-7">
        {top}
        <div className="flex flex-col gap-2.5">
          {points.map((p, i) => (
            <details key={i} className="anx-card anx-fold" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 md:px-6 md:py-5">
                <span className="an-big text-[18px] leading-snug md:text-[20px]">{p.heading}</span>
                <span aria-hidden="true" className="anx-plus" />
              </summary>
              <div className="px-5 pb-5 md:px-6 md:pb-6">{body(p.text)}</div>
            </details>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div className="flex flex-col gap-7">
        {top}
        <div className="grid gap-3 md:gap-4" style={columns(300)}>
          {points.map((p, i) => (
            <section key={i} className="anx-card an-rv flex flex-col gap-3 p-6">
              <span className="text-[13px] font-bold tracking-[0.14em]" style={act}>{String(i + 1).padStart(2, "0")}</span>
              <h3 className="an-big m-0 text-[20px] leading-snug">{p.heading}</h3>
              {body(p.text)}
            </section>
          ))}
        </div>
      </div>
    );
  }

  // "document": one readable column, numbered.
  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-8">
      {top}
      {points.map((p, i) => (
        <section key={i} className="anx-row-top flex flex-col gap-3 pt-7">
          <h3 className="an-big m-0 text-[22px] leading-tight">
            <span style={act}>{i + 1}. </span>
            {p.heading}
          </h3>
          {body(p.text)}
        </section>
      ))}
    </div>
  );
}
