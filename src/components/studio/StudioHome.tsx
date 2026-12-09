"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { MEET_HOME_HREF } from "@/lib/meet-host";
import { useSession, useSessionStatus } from "@/lib/session";
import { fetchMySites, type MySiteList, type MySiteSummary } from "@/lib/site-builder";
import { getCurrentSite, setCurrentSite } from "@/lib/site-current";
import { fetchGalleries } from "@/lib/site-galleries";
import { studioHref } from "@/lib/studio-host";
import { BuilderLoading } from "../website/builder/BuilderLoading";
import { Panel } from "../website/builder/Group";
import { Ico } from "../website/builder/icons";

const primary = "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-sm font-bold text-white shadow-sm hover:opacity-90";
const quiet = "inline-flex h-9 items-center justify-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold hover:border-ink/40";

function status(site: MySiteSummary) {
  if (!site.publishedAt) return { label: "Draft", style: "bg-amber-100 text-amber-900" };
  if (site.hasUnpublishedChanges) return { label: "Unpublished changes", style: "bg-amber-100 text-amber-900" };
  return { label: "Live", style: "bg-green-100 text-green-900" };
}

function Mark({ site }: { site: MySiteSummary }) {
  if (site.logoPath) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={site.logoPath} alt="" className="size-11 shrink-0 rounded-[12px] border border-line bg-card object-contain" />;
  }
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-brand-50 text-lg font-extrabold text-brand-500" aria-hidden="true">
      {site.title.trim().charAt(0).toUpperCase() || "W"}
    </span>
  );
}

type Tool = { label: string; hint: string; href: string; icon: string; badge?: number; needsWebsite?: boolean; external?: boolean };

function ToolTile({ tool, locked }: { tool: Tool; locked: boolean }) {
  const body = (
    <>
      <span className={cn("relative flex size-11 shrink-0 items-center justify-center rounded-[12px]", locked ? "bg-sand text-subtle" : "bg-brand-50 text-brand-500")}>
        <Ico name={tool.icon} className="size-[22px]" />
        {tool.badge ? <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-bold leading-5 text-white">{tool.badge}</span> : null}
      </span>
      <span className="min-w-0">
        <span className={cn("block text-[15px] font-extrabold leading-tight", locked && "text-muted")}>{tool.label}</span>
        <span className="mt-0.5 block text-[12px] leading-snug text-muted">{locked ? "Make a website first" : tool.hint}</span>
      </span>
    </>
  );
  const box = "flex h-full items-center gap-3 rounded-[16px] border border-line p-3.5 text-left";

  if (locked) return <div className={cn(box, "bg-sand/60")} aria-disabled="true">{body}</div>;
  const live = cn(box, "bg-card shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift");
  return tool.external ? (
    <a href={tool.href} target="_blank" rel="noopener" className={live}>{body}</a>
  ) : (
    <Link href={tool.href} className={live}>{body}</Link>
  );
}

/**
 * The Studio's home: pick which website you are working on, make another, and open any tool.
 * Orders, enquiries and earnings are for the website selected here. Galleries and meetings need no website.
 */
export function StudioHome() {
  const session = useSessionStatus();
  const user = useSession();
  const [list, setList] = useState<MySiteList | null>(null);
  const [projects, setProjects] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [pick, setPick] = useState<string | null>(null);

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/studio")}`);
    if (session !== "authenticated") return;
    let live = true;
    const timer = window.setTimeout(() => {
      fetchMySites()
        .then((sites) => live && setList(sites))
        .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load your websites."));
      fetchGalleries()
        .then((galleries) => live && setProjects(galleries.length))
        .catch(() => undefined);
    }, 0);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [session]);

  if (error) return <p className="p-10 text-center text-sm text-muted">{error}</p>;
  if (!list) return <BuilderLoading label="Opening your Studio…" />;

  const sites = list.sites;
  const current = sites.find((s) => s.id === (pick ?? getCurrentSite())) ?? sites[0] ?? null;
  const first = (user?.name ?? "").trim().split(/\s+/)[0];

  function select(id: string) {
    setCurrentSite(id);
    setPick(id);
  }

  const tools: Tool[] = [
    { label: "Website", icon: "globe", href: studioHref(current ? `/account/website?site=${current.id}` : "/account/website?new=1"), hint: current ? `Edit ${current.title}` : "Make your first website" },
    { label: "Gallery", icon: "picture", href: studioHref("/account/website/galleries"), hint: projects === null ? "Share photos with clients" : projects === 0 ? "Start your first project" : `${projects} ${projects === 1 ? "project" : "projects"}` },
    { label: "Meet", icon: "video", href: MEET_HOME_HREF, external: true, hint: "Video meetings" },
    { label: "Orders", icon: "bag", href: studioHref("/account/website/orders"), needsWebsite: true, hint: current ? `${current.orderCount} ${current.orderCount === 1 ? "order" : "orders"}` : "" },
    { label: "Enquiries", icon: "mail", href: studioHref("/account/website/enquiries"), needsWebsite: true, badge: current?.newEnquiries, hint: current && current.newEnquiries > 0 ? `${current.newEnquiries} new` : "Messages from visitors" },
    { label: "Earnings", icon: "wallet", href: studioHref("/account/website/earnings"), needsWebsite: true, hint: "Money from your orders" },
    { label: "Products", icon: "tag", href: studioHref("/account/website/products"), needsWebsite: true, hint: current ? `${current.productCount} ${current.productCount === 1 ? "product" : "products"}` : "" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="m-0 text-[26px] font-extrabold tracking-[-0.02em] sm:text-[32px]">{first ? `Hello, ${first}` : "Welcome to Studio"}</h1>
      <p className="m-0 mt-1 text-sm text-muted">Everything for your business in one place.</p>

      <Panel className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-brand-50 px-4 py-3.5">
          <div>
            <h2 className="m-0 text-[17px] font-extrabold">Your websites</h2>
            <p className="m-0 mt-0.5 text-[13px] text-muted">
              {sites.length === 0 ? "You have none yet." : `${sites.length} of ${list.limit}. Orders, enquiries and earnings below are for the one you select.`}
            </p>
          </div>
          {list.canCreate && sites.length > 0 && (
            <Link href={studioHref("/account/website?new=1")} onClick={() => setCurrentSite(null)} className={primary}>
              <Ico name="plus" />
              Create a website
            </Link>
          )}
        </div>

        {sites.length === 0 ? (
          <div className="p-8 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-500"><Ico name="globe" className="size-7" /></span>
            <p className="m-0 mt-4 text-lg font-extrabold">Make your first website</p>
            <p className="m-0 mx-auto mt-1 max-w-sm text-sm text-muted">Pick a design made for your kind of business and answer a few questions. It takes a few minutes.</p>
            <Link href={studioHref("/account/website?new=1")} onClick={() => setCurrentSite(null)} className={cn(primary, "mt-5")}>Create a website</Link>
          </div>
        ) : (
          <ul role="radiogroup" aria-label="Select a website" className="m-0 list-none divide-y divide-line p-0">
            {sites.map((site) => {
              const st = status(site);
              const on = site.id === current?.id;
              return (
                <li key={site.id} className={cn("flex flex-wrap items-center gap-3 px-4 py-3", on && "bg-brand-50/50")}>
                  <button type="button" role="radio" aria-checked={on} onClick={() => select(site.id)} className="flex min-w-0 flex-1 basis-64 items-center gap-3 text-left">
                    <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border-2", on ? "border-brand-500" : "border-line-strong")}>{on && <span className="size-2.5 rounded-full bg-brand-500" />}</span>
                    <Mark site={site} />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[15px] font-extrabold">{site.title}</span>
                        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", st.style)}>{st.label}</span>
                      </span>
                      <span className="block truncate text-[12px] text-muted">{site.name ? `${site.name}.rezlify.com` : "No address yet"}</span>
                    </span>
                  </button>
                  <div className="flex gap-2">
                    <Link href={studioHref(`/account/website?site=${site.id}`)} className={quiet}>Open</Link>
                    {site.publishedAt && site.name && <a href={`https://${site.name}.rezlify.com`} target="_blank" rel="noopener noreferrer" className={quiet}>View live</a>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {sites.length > 0 && (
          <div className="border-t border-line px-4 py-2.5 text-right">
            <Link href={studioHref("/account/websites")} className="text-[13px] font-semibold text-brand-600 hover:underline">Manage websites</Link>
          </div>
        )}
      </Panel>

      <h2 className="m-0 mb-3 mt-8 text-[13px] font-bold uppercase tracking-[0.08em] text-muted">Your tools</h2>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <li key={tool.label}>
            <ToolTile tool={tool} locked={Boolean(tool.needsWebsite) && !current} />
          </li>
        ))}
        <li>
          <div className="flex h-full items-center gap-3 rounded-[16px] border-2 border-dashed border-line-strong p-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-sand text-subtle"><Ico name="sparkle" className="size-[22px]" /></span>
            <span>
              <span className="block text-[15px] font-extrabold text-muted">More coming</span>
              <span className="block text-[12px] text-muted">New tools will appear here.</span>
            </span>
          </div>
        </li>
      </ul>
    </div>
  );
}
