"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogoMaker } from "@/components/sites/LogoMaker";
import { SectionEdit, type SectionEditApi } from "@/components/sites/SectionEdit";
import { SitePage } from "@/components/sites/SitePage";
import { readable } from "@/lib/color";
import { storeSerif } from "@/lib/store-font";
import type { ShopPage } from "@/lib/server/shops";
import { useSession, useSessionStatus } from "@/lib/session";
import { QUICK_ACTIONS, styleOf, type QuickAction } from "@/lib/site-style";
import { QuickActionEditor, StylePanel } from "@/components/sites/StylePanel";
import { AiWriter } from "@/components/sites/AiWriter";
import { TextAiBar } from "@/components/sites/TextAiBar";
import { ShopTemplatePicker } from "@/components/shop/ShopTemplatePicker";
import { PriceListEditor } from "@/components/sites/PriceListEditor";
import { serviceList, tradesOf, type SvcView } from "@/components/svc/pages";
import { isTemplate } from "@/components/svc/templates";
import { applyTemplate, AreasEditor, BadgesEditor, DesignPicker, nextDesign, ResetWords, StepsEditor, TemplatePicker, TrustToggles } from "@/components/sites/TemplateControls";
import { HeroPhotos, PhotoPicker } from "@/components/sites/PhotoPicker";
import { ItemPicker, type PickItem } from "@/components/sites/ItemPicker";
import {
  checkSiteName,
  connectSiteDomain,
  fetchMySite,
  fetchSiteDomain,
  removeSiteDomain,
  fetchSiteStore,
  paySite,
  renameSite,
  saveSite,
  sectionName,
  SiteError,
  sitePreviewLink,
  socialLabel,
  startSite,
  stateLabel,
  submitSite,
  uploadSitePhoto,
  type MySite,
  type MySiteResponse,
  type SiteContent,
  type SiteDomain,
  type SiteOptions,
  type SiteType,
  type StoreLook,
  type BusinessLook,
  type PortfolioLook,
  type SiteSection,
  type StoreSettings,
  type StoreBanner,
  type PolicyKey,
  type CollectionStyle,
  type StoreCollection,
  type SiteTestimonial,
  type SocialKey,
  type StoreFeed,
} from "@/lib/sites";
import { cn } from "@/lib/utils";

/**
 * Get your business webpage: choose a name, make it yours with a live preview, send it for review,
 * then pay to go live. Every change is checked before it goes live; the approved version stays up meanwhile.
 */

const field = "h-11 w-full rounded-[10px] border border-line-strong bg-card px-3.5 text-[15px] focus:border-ink/40 focus:outline-none";
const label = "mb-1.5 block text-sm font-semibold";
const dark = "inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white disabled:opacity-50";
const outline = "inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/30 disabled:opacity-50";
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

type Tab = "style" | "page" | "contact" | "settings";

/** Only complete items are saved (the API checks each one); half-written ones wait in the builder. */
/**
 * A change made by typing on the preview, as a patch for the draft. Lists are changed in place
 * ("offerings.2.title"); an empty optional line becomes nothing, an empty required one is ignored.
 */
function textPatch(d: SiteContent, path: string, value: string): Partial<SiteContent> {
  const v = value.trim();
  // A trust badge: the list shown (Rezlify's or theirs) becomes theirs, with this one changed or removed.
  if (path.startsWith("badges:")) {
    const [, index, list] = path.split(":");
    let shown: string[] = [];
    try {
      shown = JSON.parse(decodeURIComponent(list)) as string[];
    } catch {
      return {};
    }
    const at = Number(index);
    const next = (v ? shown.map((b, j) => (j === at ? v.slice(0, 40) : b)) : shown.filter((_, j) => j !== at)).filter((b, j, all) => b.trim() && all.indexOf(b) === j).slice(0, 6);
    return { badges: next };
  }
  // A template's own words: changed, or hidden when emptied (null).
  if (path.startsWith("texts:")) return { texts: { ...(d.texts ?? {}), [path.slice(6)]: v || null } };
  const [head, index, field] = path.split(".");
  const i = Number(index);
  switch (head) {
    case "headline":
      return { headline: v || null };
    case "about":
      return { about: v || null };
    case "cta":
      if (!d.cta) return {};
      if (index === "title") return v ? { cta: { ...d.cta, title: v } } : {};
      return { cta: { ...d.cta, text: v || null } };
    case "offerings":
      if (field === "title") return v ? { offerings: d.offerings.map((o, j) => (j === i ? { ...o, title: v } : o)) } : {};
      return { offerings: d.offerings.map((o, j) => (j === i ? { ...o, description: v || null } : o)) };
    case "steps": {
      const steps = d.steps ?? [];
      if (field === "title") return v ? { steps: steps.map((st, j) => (j === i ? { ...st, title: v } : st)) } : {};
      return { steps: steps.map((st, j) => (j === i ? { ...st, text: v || null } : st)) };
    }
    case "faq":
      return v ? { faq: d.faq.map((f, j) => (j === i ? { ...f, [field]: v } : f)) } : {};
    case "highlights":
      return v ? { highlights: d.highlights.map((h, j) => (j === i ? { ...h, [field]: v } : h)) } : {};
    default:
      return {};
  }
}

/** The quick action as it can be saved: one still waiting for its username or link stays off for now. */
function quickToSave(qa: QuickAction): QuickAction {
  const value = qa.value?.trim() || null;
  const waiting = QUICK_ACTIONS[qa.action].needsValue && !value;
  return { ...qa, on: qa.on && !waiting, value, label: qa.label?.trim() || null, color: qa.color && /^#[0-9A-F]{6}$/i.test(qa.color) ? qa.color.toUpperCase() : null };
}

function readyToSave(d: SiteContent) {
  return {
    highlights: d.highlights.filter((h) => h.value.trim() && h.label.trim()),
    offerings: d.offerings.filter((o) => o.title.trim()).map((o) => ({ ...o, price: o.price && o.price > 0 ? o.price : null })),
    gallery: d.gallery,
    testimonials: d.testimonials
      .filter((t) => t.name.trim() && t.quote.trim().length >= 10)
      .map((t) => ({
        name: t.name,
        role: t.role,
        quote: t.quote,
        photo: t.photo,
        rating: t.rating,
        social: t.social?.url?.trim() ? { network: t.social.network, handle: t.social.url } : null,
      })),
    faq: d.faq.filter((f) => f.q.trim() && f.a.trim()),
    cta: d.cta?.title.trim() ? d.cta : null,
  };
}

export function SiteBuilder() {
  const status = useSessionStatus();
  const user = useSession();
  const router = useRouter();
  const [res, setRes] = useState<MySiteResponse | null>(null);
  const [error, setError] = useState("");
  const [shopPage, setShopPage] = useState<ShopPage | null>(null);

  useEffect(() => {
    if (status === "guest") router.replace(`/login?next=${encodeURIComponent("/account/website")}`);
  }, [status, router]);

  const load = useCallback(async () => {
    try {
      setRes(await fetchMySite());
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "We couldn't load your webpage.");
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") void load();
  }, [status, load]);

  // The business's own content (products, services, reviews…) for the preview.
  const slug = user?.business?.slug;
  useEffect(() => {
    if (!slug) return;
    fetch(`/api/shops/${slug}`, { headers: { Accept: "application/json" }, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => {
        if (!b?.shop) return;
        setShopPage({ shop: b.shop, isOwner: true, ownerNotice: null, listings: b.data ?? [], page: 1, lastPage: b.meta?.last_page ?? 1, total: b.meta?.total ?? 0 });
      })
      .catch(() => undefined);
  }, [slug]);

  if (status !== "authenticated" || (!res && !error)) return <p className="text-sm text-muted">Loading…</p>;
  if (error && !res) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-line bg-card p-6 text-center">
        <p className="font-semibold">{error}</p>
        <Link href="/account/business" className={cn(dark, "mt-4")}>
          Your business
        </Link>
      </div>
    );
  }
  if (!res) return null;

  if (!res.data) return <Start res={res} onStarted={(site) => setRes({ ...res, data: site })} />;

  return <Builder site={res.data} options={res.data.options} shopPage={shopPage} onChange={(site) => setRes({ ...res, data: site })} />;
}

/* ---------------------------------- start ---------------------------------- */

function NameField({ value, onChange, current }: { value: string; onChange: (v: string) => void; current?: string | null }) {
  const [check, setCheck] = useState<{ name: string; available: boolean; reason: string | null } | null>(null);
  const clean = value.trim().toLowerCase();

  useEffect(() => {
    if (clean.length < 3 || clean === current) {
      setCheck(null);
      return;
    }
    const t = window.setTimeout(() => {
      checkSiteName(clean)
        .then(setCheck)
        .catch(() => setCheck(null));
    }, 350);
    return () => window.clearTimeout(t);
  }, [clean, current]);

  return (
    <div>
      <div className="flex items-center overflow-hidden rounded-[10px] border border-line-strong bg-card focus-within:border-ink/40">
        <span className="pl-3.5 text-[15px] text-muted">https://</span>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^A-Za-z0-9-]/g, "").slice(0, 30))}
          placeholder="yourbusiness"
          className="h-11 min-w-0 flex-1 bg-transparent px-1 text-[15px] font-semibold focus:outline-none"
          autoCapitalize="none"
          spellCheck={false}
        />
        <span className="pr-3.5 text-[15px] text-muted">.rezlify.com</span>
      </div>
      {check && check.name === clean ? (
        <p className={cn("mt-1.5 text-sm font-medium", check.available ? "text-brand-700" : "text-danger-600")}>{check.available ? "Available" : check.reason}</p>
      ) : (
        <p className="mt-1.5 text-xs text-muted">3 to 30 letters, numbers or hyphens.</p>
      )}
    </div>
  );
}

function Start({ res, onStarted }: { res: MySiteResponse; onStarted: (site: MySite) => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function go() {
    setBusy(true);
    setError("");
    try {
      onStarted((await startSite(name.trim().toLowerCase())).data);
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "We couldn't start your webpage.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">Business webpage</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">Your own website, built from your Rezlify page</h1>
      <p className="mt-3 text-[15px] text-muted">
        Your products, services, work and reviews, on a page with your colours and your name. It updates itself whenever you add things on Rezlify, and buying or
        booking stays protected.
      </p>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {[
          ["Your address", "yourbusiness.rezlify.com, and your own domain later, at no extra cost"],
          ["Looks like you", "Your colours, layout, photos and words"],
          ["See it first", "Build it and preview it before you pay anything"],
          ["Checked by us", "We review every version, so your page always looks right"],
        ].map(([t, d]) => (
          <li key={t} className="rounded-2xl border border-line bg-card p-4">
            <p className="font-semibold">{t}</p>
            <p className="mt-0.5 text-sm text-muted">{d}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-2xl border border-line bg-card p-5">
        {res.open ? (
          <>
            <label className={label}>Choose your address</label>
            <NameField value={name} onChange={setName} />
            {error ? <p className="mt-2 text-sm text-danger-600">{error}</p> : null}
            <button type="button" disabled={busy || name.trim().length < 3} onClick={() => void go()} className={cn(dark, "mt-4 h-11 w-full sm:w-auto")}>
              {busy ? "Starting…" : "Start building"}
            </button>
            <p className="mt-3 text-xs text-muted">
              We hold the name for {res.options.nameRules.holdHours} hours while you build. When you&apos;re happy, send it for review; once approved, it&apos;s {naira(res.price.feeNaira)} for{" "}
              {res.price.periodMonths} months.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">New webpages are paused right now. Please check back soon.</p>
        )}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sand p-4">
        <div>
          <p className="font-semibold">Need something bigger?</p>
          <p className="text-sm text-muted">Online payments, bookings, your own design or an app: our team can build and host it.</p>
        </div>
        <Link href="/custom-website" className={outline}>
          Talk to our experts
        </Link>
      </div>
    </div>
  );
}

/* --------------------------------- builder --------------------------------- */

function Builder({ site, options, shopPage, onChange }: { site: MySite; options: SiteOptions; shopPage: ShopPage | null; onChange: (s: MySite) => void }) {
  const [draft, setDraft] = useState<SiteContent>(site.draft);
  const [tab, setTab] = useState<Tab>("style");
  // The part of the page whose settings are open (Page tab), shared with the preview.
  const [openPart, setOpenPart] = useState<string | null>("top");
  // The spot whose photo is being chosen (templates).
  const [pickSlot, setPickSlot] = useState<string | null>(null);
  // Templates: the page of the website shown in the preview ("home", "services", "services/{key}", "about"…).
  const [svcPage, setSvcPage] = useState("home");
  const previewBox = useRef<HTMLDivElement>(null);
  const fromPreview = useRef(false);
  const [device, setDevice] = useState<"phone" | "computer">("computer");
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const dirty = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  // Save a second after the last change. Nothing goes live until it's reviewed.
  const save = useCallback(
    async (next: SiteContent) => {
      setSaving("saving");
      setError("");
      try {
        const { data } = await saveSite({
          type: next.type,
          theme: { color: next.theme.color, mode: next.theme.mode, layout: next.theme.layout, grid: next.theme.grid, strip: next.theme.strip, ...styleOf(next.theme) },
          ...(next.quickAction ? { quickAction: quickToSave(next.quickAction) } : {}),
          ...(next.business ? { business: { look: next.business.look } } : {}),
          ...(next.portfolio ? { portfolio: { look: next.portfolio.look } } : {}),
          ...(next.store
            ? {
                store: {
                  look: next.store.look,
                  announcement: next.store.announcement?.text.trim() ? { text: next.store.announcement.text.trim(), link: next.store.announcement.link } : null,
                  // Slides without a photo yet wait in the builder.
                  banners: next.store.banners.filter((b) => b.photo).map((b) => ({ photo: b.photo, title: b.title, text: b.text, button: b.button, link: b.link })),
                  policies: next.store.policies,
                },
              }
            : {}),
          ...(next.brand
            ? {
                brand: {
                  // "Upload" with nothing uploaded yet waits in the builder.
                  logoType: next.brand.logoType === "upload" && !next.brand.logo ? "shop" : next.brand.logoType,
                  logo: next.brand.logo,
                  iconType: next.brand.iconType === "upload" && !next.brand.favicon ? "auto" : next.brand.iconType,
                  favicon: next.brand.favicon,
                  showName: next.brand.showName,
                  name: next.brand.name?.trim() || null,
                  mark: { ...next.brand.mark, text: next.brand.mark.text.trim() },
                },
              }
            : {}),
          template: next.template ?? null,
          heroDesign: next.heroDesign ?? null,
          heroShade: next.heroShade ?? null,
          texts: next.texts ?? {},
          // Each section: the owner's list, or null for automatic.
          picks: Object.fromEntries((["products", "portfolio", "packages", "reviews", "services"] as const).map((k) => [k, next.picks?.[k] ?? null])),
          images: Object.fromEntries(Object.entries(next.images ?? {}).map(([k, img]) => [k, { kind: img.kind, ref: img.ref, x: img.x, y: img.y }])),
          badges: next.badges ?? [],
          steps: (next.steps ?? []).filter((st) => st.title.trim()).map((st) => ({ title: st.title.trim(), text: st.text?.trim() || null })),
          areas: next.areas ?? [],
          // Items still being typed (no name yet) wait until they have one.
          priceList: next.priceList
            ? { ...next.priceList, groups: next.priceList.groups.map((g) => ({ name: g.name?.trim() || null, items: g.items.filter((it) => it.name.trim()).map((it) => ({ ...it, name: it.name.trim() })) })) }
            : null,
          headline: next.headline,
          about: next.about,
          heroPhotoId: next.heroPhotoId,
          sections: next.sections,
          featured: next.featured,
          ...(next.collections ? { collections: next.collections.map((c) => ({ id: c.id, title: c.title.trim() || "New section", text: c.text, style: c.style, photo: c.photo, button: c.button, products: c.products })) } : {}),
          dealsUnder: next.dealsUnder,
          ...readyToSave(next),
          contact: next.contact,
          socials: next.socials,
          seo: next.seo,
        });
        dirty.current = false;
        onChange(data);
        setSaving("saved");
      } catch (e) {
        setSaving("error");
        setError(e instanceof SiteError ? e.message : "We couldn't save. Check your connection.");
      }
    },
    [onChange],
  );

  function edit(patch: Partial<SiteContent>) {
    setDraft((d) => {
      const next = { ...d, ...patch };
      dirty.current = true;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void save(next), 1500);
      return next;
    });
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Editing on the preview: move, hide and open sections right where they are on the page.
  const shownKeys = () => Array.from(previewBox.current?.querySelectorAll<HTMLElement>("[data-edit-key]") ?? []).map((el) => el.dataset.editKey!).filter((k) => k !== "top");
  const sectionEdit: SectionEditApi = {
    selected: tab === "page" ? openPart : null,
    select: (key) => {
      fromPreview.current = true;
      setTab("page");
      setOpenPart(key);
      // Bring its settings into view in the controls.
      window.setTimeout(() => document.getElementById(`part-${key}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
    },
    move: (key, target, place) => {
      const list = draft.sections.filter((x) => x.key !== key);
      const moving = draft.sections.find((x) => x.key === key);
      const at = list.findIndex((x) => x.key === target);
      if (!moving || at < 0) return;
      list.splice(place === "before" ? at : at + 1, 0, moving);
      edit({ sections: list });
    },
    step: (key, dir) => {
      const keys = shownKeys();
      const neighbour = keys[keys.indexOf(key) + dir];
      if (neighbour) sectionEdit.move(key, neighbour, dir < 0 ? "before" : "after");
    },
    hide: (key) => edit({ sections: draft.sections.map((x) => (x.key === key ? { ...x, on: false } : x)) }),
    label: (key) => (key === "top" ? "Top of the page" : sectionName(key as SiteSection, draft)),
    // Items from the profile: hide or reorder them right on the page.
    setPicks: (key, ids) => edit({ picks: { ...(draft.picks ?? {}), [key]: ids } }),
    // Photos: pick one for a spot right on the page.
    pickPhoto: (slot) => setPickSlot(slot),
    // Text changed by clicking it on the page.
    setText: (path, value) => edit(textPatch(draft, path, value)),
    // Templates: try the section's next design right on the page.
    nextDesign: (key) => nextDesign(draft, options, key)?.name ?? null,
    swap: (key) => {
      const next = nextDesign(draft, options, key);
      if (!next) return;
      if (key === "top") edit({ heroDesign: next.design });
      else edit({ sections: draft.sections.map((x) => (x.key === key ? (next.design ? { ...x, design: next.design } : { key: x.key, on: x.on }) : x)) });
    },
  };

  // Opening a part in the Page tab scrolls the preview to it (not when it was tapped there).
  useEffect(() => {
    if (fromPreview.current) {
      fromPreview.current = false;
      return;
    }
    const box = previewBox.current;
    if (!box || !openPart || tab !== "page") return;
    const el = box.querySelector<HTMLElement>(`[data-edit-key="${CSS.escape(openPart)}"]`);
    if (!el) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12;
    box.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [openPart, tab]);

  // A store's shelves, as saved (refreshed after each save).
  const [store, setStore] = useState<StoreFeed | null>(null);
  const isStore = draft.type === "store";
  useEffect(() => {
    if (!isStore || !site.name) return;
    let live = true;
    fetchSiteStore(site.name)
      .then((feed) => live && setStore(feed))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [isStore, site.name, site.draft]);

  // What the preview draws: the draft with the chosen colour and photo filled in.
  // Templates have more pages than home; the preview can show each one.
  const templated = draft.type === "business" && isTemplate(draft.template);
  const trades = useMemo(() => tradesOf(shopPage?.shop.artisan), [shopPage]);
  const services = useMemo(() => (templated ? serviceList(draft, trades) : []), [templated, draft, trades]);
  const svcPages = templated
    ? [
        { value: "home", label: "Home page" },
        { value: "services", label: "Services" },
        ...services.map((o) => ({ value: `services/${o.key}`, label: `  · ${o.title}` })),
        { value: "about", label: "About" },
        { value: "work", label: "Our work" },
        { value: "contact", label: "Contact" },
      ]
    : null;
  const svcView: SvcView | null = !templated
    ? null
    : svcPage.startsWith("services/")
      ? services.some((o) => `services/${o.key}` === svcPage)
        ? { kind: "service", slug: svcPage.slice(9) }
        : null
      : svcPage === "services" || svcPage === "about" || svcPage === "work" || svcPage === "contact"
        ? { kind: svcPage }
        : null;

  function openSvcPage(page: string, then?: string) {
    setSvcPage(page);
    window.setTimeout(() => {
      const box = previewBox.current;
      if (!box) return;
      const el = then ? box.querySelector<HTMLElement>(`#${CSS.escape(then)}`) : null;
      box.scrollTo({ top: el ? el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12 : 0 });
    }, 60);
  }

  /** Links inside the preview: "#rz-page:services" opens that page here; "#reviews" from another page goes home first. */
  function previewClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!templated) return;
    const a = (e.target as HTMLElement).closest("a");
    const href = a?.getAttribute("href") ?? "";
    if (href.startsWith("#rz-page:")) {
      e.preventDefault();
      openSvcPage(href.slice(9));
      return;
    }
    if (href.startsWith("#") && href.length > 1 && svcView) {
      const box = previewBox.current;
      if (box?.querySelector(`#${CSS.escape(href.slice(1))}`)) return;
      e.preventDefault();
      openSvcPage("home", href.slice(1));
    }
  }

  const preview = useMemo<SiteContent>(
    () => ({
      ...draft,
      theme: { ...draft.theme, accent: /^#[0-9A-Fa-f]{6}$/.test(draft.theme.color) ? draft.theme.color.toUpperCase() : options.colors.find((c) => c.key === draft.theme.color)?.hex },
      heroPhotoUrl: options.photos.find((p) => p.id === draft.heroPhotoId)?.url ?? null,
      // Chosen products and reviews, from what the builder already has (the live page gets them from the API).
      picked: {
        products: (draft.picks?.products ?? [])
          .map((id) => options.listings.find((l) => l.id === id))
          .filter((l): l is SiteOptions["listings"][number] => Boolean(l))
          .map((l) => ({ id: l.id, title: l.title, price: l.price, photo: l.photoUrl ? { url: l.photoUrl } : null }) as never),
        reviews: (draft.picks?.reviews ?? [])
          .map((id) => options.reviews?.find((r) => r.id === id))
          .filter((r): r is NonNullable<SiteOptions["reviews"]>[number] => Boolean(r))
          .map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, reviewer: { name: r.name, avatarUrl: null }, service: r.trade ? { trade: r.trade } : null }) as never),
      },
      // Stock photos for their trade, as the live page will have them once a template is on.
      stockPhotos: draft.template ? (options.stockPhotos ?? []).slice(0, 12) : [],
      galleryPhotos: draft.gallery
        .map((id) => options.photos.find((p) => p.id === id))
        .filter((p): p is { id: number; url: string | null } => Boolean(p))
        .map((p) => ({ ...p, width: null, height: null })),
      // Half-written testimonials and questions don't show until they're complete.
      ...{ ...readyToSave(draft), testimonials: draft.testimonials.filter((t) => t.name.trim() && t.quote.trim().length >= 10) },
    }),
    [draft, options],
  );

  async function act(kind: "submit" | "link") {
    setBusy(kind);
    setError("");
    setNotice("");
    try {
      if (dirty.current) {
        window.clearTimeout(timer.current);
        await save(draft);
      }
      if (kind === "submit") {
        const r = await submitSite();
        onChange(r.data);
        setNotice(r.message);
      } else {
        const r = await sitePreviewLink();
        try {
          await navigator.clipboard.writeText(r.url);
          setNotice(`Link copied. ${r.message}`);
        } catch {
          setNotice(`${r.message} ${r.url}`);
        }
      }
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "That didn't work. Please try again.");
    } finally {
      setBusy("");
    }
  }

  const st = stateLabel[site.state];
  const canSubmit = Boolean(site.name) && !site.suspended && (site.hasUnsubmittedChanges || Boolean(site.requestedName)) && site.review.status !== "in_review";
  const inReview = site.review.status === "in_review";

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
      {/* Controls */}
      <div className="min-w-0 space-y-4">
        <div className="rounded-2xl border border-line bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg font-extrabold">Your webpage</h1>
            <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", st.tone === "good" ? "bg-primary-soft text-brand-700" : st.tone === "wait" ? "bg-amber-100 text-amber-900" : "bg-sand text-muted")}>
              {st.text}
            </span>
          </div>
          {site.url ? (
            site.live ? (
              <a href={site.url} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-sm font-semibold text-brand-700 hover:underline">
                {site.url.replace("https://", "")}
              </a>
            ) : (
              <p className="mt-1 truncate text-sm font-semibold text-ink-3">{site.url.replace("https://", "")}</p>
            )
          ) : (
            <ReleasedName site={site} onChange={onChange} onChoose={() => setTab("settings")} />
          )}
          {site.live ? (
            <Link href="/account/website/requests" className="mt-3 flex items-center justify-between rounded-xl bg-sand px-3 py-2.5 text-sm font-semibold hover:bg-sand/70">
              Requests from your website
              {site.unreadRequests ? <span className="rounded-full bg-brand-700 px-2 py-0.5 text-[11px] font-bold text-white">{site.unreadRequests} new</span> : <span className="text-muted">→</span>}
            </Link>
          ) : null}
          {site.nameHeldUntil ? <p className="mt-1 text-xs text-muted">Held for you until {new Date(site.nameHeldUntil).toLocaleString("en-NG", { hour: "numeric", minute: "2-digit", day: "numeric", month: "short" })}. Send it for review to keep it.</p> : null}

          {site.review.status === "rejected" && site.review.note ? (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
              <span className="font-semibold">What to change: </span>
              {site.review.note}
            </p>
          ) : null}
          {inReview ? <p className="mt-3 rounded-xl bg-sand px-3 py-2.5 text-sm text-ink-3">We&apos;re checking your page. {site.live ? "Your current page stays live meanwhile." : "We'll email you."} You can keep editing; send again after we decide.</p> : null}
          {site.suspended ? <p className="mt-3 rounded-xl bg-danger-50 px-3 py-2.5 text-sm text-danger-600">Suspended: {site.suspended.reason}</p> : null}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" disabled={!canSubmit || busy !== ""} onClick={() => void act("submit")} className={dark}>
              {busy === "submit" ? "Sending…" : site.published ? "Send changes for review" : "Send for review"}
            </button>
            <button type="button" disabled={!site.name || busy !== ""} onClick={() => void act("link")} className={outline}>
              {busy === "link" ? "Making link…" : "Share a preview"}
            </button>
            <span className="text-xs text-muted">{saving === "saving" ? "Saving…" : saving === "saved" ? "Saved" : saving === "error" ? "Not saved" : ""}</span>
          </div>
          {notice ? <p className="mt-3 text-sm font-medium text-brand-700">{notice}</p> : null}
          {error ? <p className="mt-3 text-sm font-medium text-danger-600">{error}</p> : null}
        </div>

        <PaymentBox site={site} onChange={onChange} />

        <p className="px-1 text-xs text-muted">
          Need online payments, bookings or your own design?{" "}
          <Link href="/custom-website" className="font-semibold text-brand-700 hover:underline">
            Talk to our experts
          </Link>
        </p>

        {/* Tabs */}
        <div className="rounded-2xl border border-line bg-card">
          <div className="grid grid-cols-4 gap-1 border-b border-line p-1.5">
            {(
              [
                ["style", "Style", "Look, colour, logo"],
                ["page", "Page", "Sections and words"],
                ["contact", "Contact", "WhatsApp, phone"],
                ["settings", "Settings", "Address, Google"],
              ] as [Tab, string, string][]
            ).map(([id, text, hint]) => (
              <button key={id} type="button" onClick={() => setTab(id)} title={hint} className={cn("flex flex-col items-center rounded-lg px-1 py-2 text-center", tab === id ? "bg-sand text-ink" : "text-muted hover:text-ink")}>
                <span className="text-sm font-bold">{text}</span>
                <span className="hidden text-[10px] font-medium leading-tight opacity-80 sm:block">{hint}</span>
              </button>
            ))}
          </div>
          <div className="space-y-5 p-4">
            {tab === "style" ? (
              <DesignTab
                draft={draft}
                options={options}
                edit={edit}
                name={shopPage?.shop.name ?? ""}
                shopPhoto={shopPage?.shop.profilePhotoUrl ?? null}
                trades={trades}
                onType={(type) => {
                  // The new type's sections, keeping what was switched on or off (the API does the same).
                  const was = new Map(draft.sections.map((x) => [x.key, x.on]));
                  const sections = options.sectionsByType[type].map((key) => ({ key, on: was.get(key) ?? key !== "deals" }));
                  edit({ type, sections });
                }}
              />
            ) : null}
            {tab === "page" ? <PageTab draft={draft} edit={edit} options={options} goTo={setTab} open={openPart} setOpen={setOpenPart} pickPhoto={setPickSlot} shopPage={shopPage} /> : null}
            {tab === "contact" ? <ContactTab draft={draft} options={options} edit={edit} /> : null}
            {tab === "settings" ? <SettingsTab draft={draft} edit={edit} site={site} onChange={onChange} /> : null}
          </div>
        </div>
      </div>

      {/* Live preview */}
      <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-ink-3">
            Preview <span className="hidden font-normal text-muted xl:inline">· {draft.template ? "click any text to change it; point at a section to move or restyle it" : "point at a section to move, hide or edit it"}</span>
          </p>
          {svcPages ? (
            <select
              value={svcView ? svcPage : "home"}
              onChange={(e) => openSvcPage(e.target.value)}
              aria-label="Page shown in the preview"
              className="ml-auto h-10 max-w-[46%] rounded-lg border border-line-strong bg-card px-2.5 text-sm font-semibold"
            >
              {svcPages.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          ) : null}
          <div className="inline-flex rounded-lg bg-sand p-1">
            {(["computer", "phone"] as const).map((d) => (
              <button key={d} type="button" onClick={() => setDevice(d)} className={cn("h-8 rounded-md px-3 text-xs font-semibold capitalize", device === d ? "bg-card text-ink shadow-[var(--shadow-card)]" : "text-muted")}>
                {d}
              </button>
            ))}
          </div>
        </div>
        <div className={cn("mx-auto overflow-hidden rounded-[22px] border border-line bg-card shadow-[var(--shadow-card)]", device === "phone" ? "max-w-[390px]" : "w-full")}>
          <div className="flex items-center gap-1.5 border-b border-line bg-paper px-3 py-2">
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="ml-2 truncate rounded-md bg-card px-2 py-0.5 text-[11px] text-muted">{site.name ? `${site.name}.${options.domain}` : "yourbusiness.rezlify.com"}
              {svcView ? `/${svcPage}` : ""}
            </span>
          </div>
          <div ref={previewBox} onClickCapture={previewClick} className={cn("relative h-[72vh] overflow-y-auto", storeSerif.variable)}>
            <SectionEdit.Provider value={sectionEdit}>
            <SitePage
              content={preview}
              site={{ shop: { slug: shopPage?.shop.slug ?? "", name: shopPage?.shop.name ?? "", kind: shopPage?.shop.kind ?? "shop", logoUrl: shopPage?.shop.profilePhotoUrl ?? null, place: [shopPage?.shop.city, shopPage?.shop.state].filter(Boolean).join(", "), address: draft.contact.showAddress ? (shopPage?.shop.address ?? null) : null, isVerified: Boolean(shopPage?.shop.owner.isVerified), isBusinessVerified: Boolean(shopPage?.shop.isCacVerified) } }}
              page={shopPage}
              rezlify={typeof window !== "undefined" ? window.location.origin : "https://www.rezlify.com"}
              compact={device === "phone"}
              framed
              store={isStore ? store : null}
              productsHref={isStore && site.url ? `${site.url}/products` : null}
              workHref={site.url ? `${site.url}/work/{id}` : null}
              homeHref={svcPages ? "#rz-page:home" : (site.url ?? undefined)}
              productHref={site.url ? `${site.url}/p/{slug}` : null}
              pageHref={svcPages ? "#rz-page:{page}" : site.url ? `${site.url}/{page}` : null}
              svcView={svcView}
            />
            </SectionEdit.Provider>
            {/* AI buttons over the text being edited. */}
            {options.aiWrite ? <TextAiBar box={previewBox} /> : null}
            {pickSlot ? (
              <PhotoPicker
                slot={pickSlot}
                value={draft.images?.[pickSlot]}
                photos={options.photos}
                stock={options.stockPhotos}
                onClose={() => setPickSlot(null)}
                onSave={(img) => {
                  const images = { ...(draft.images ?? {}) };
                  if (img) images[pickSlot] = img;
                  else delete images[pickSlot];
                  edit({ images });
                  setPickSlot(null);
                }}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- tabs ---------------------------------- */

type EditProps = { draft: SiteContent; edit: (patch: Partial<SiteContent>) => void };

const TYPES: Record<SiteType, { title: string; text: string }> = {
  store: { title: "Store", text: "An online shop: your products on shelves, categories and an all-products page." },
  business: { title: "Business", text: "For services: what you do, how booking works, reviews and contact." },
  portfolio: { title: "Portfolio", text: "Your work first: big project pages that show what you can do." },
};

const HEX = /^#[0-9A-Fa-f]{6}$/;

/** Ready-made colours, plus their own: a picker and a box for a colour code (e.g. from their logo). */
function ColourPicker({ value, colors, onChange }: { value: string; colors: { key: string; hex: string }[]; onChange: (color: string) => void }) {
  const custom = HEX.test(value);
  const [code, setCode] = useState(custom ? value.toUpperCase() : "");
  const [open, setOpen] = useState(custom);
  const shown = custom ? value : (colors.find((c) => c.key === value)?.hex ?? "#0B6B45");
  const check = readable(shown);

  function applyCode(next: string) {
    const v = next.trim().startsWith("#") ? next.trim() : `#${next.trim()}`;
    setCode(v.toUpperCase().slice(0, 7));
    if (HEX.test(v)) onChange(v.toUpperCase());
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => (
          <button
            key={c.key}
            type="button"
            aria-label={c.key}
            title={c.key}
            onClick={() => {
              setOpen(false);
              onChange(c.key);
            }}
            className={cn("h-9 w-9 rounded-full ring-offset-2 ring-offset-card", value === c.key ? "ring-2 ring-ink" : "ring-1 ring-line")}
            style={{ background: c.hex }}
          />
        ))}
        <button
          type="button"
          aria-label="Your own colour"
          title="Your own colour"
          onClick={() => setOpen(true)}
          className={cn("flex h-9 w-9 items-center justify-center rounded-full ring-offset-2 ring-offset-card", custom ? "ring-2 ring-ink" : "ring-1 ring-line")}
          style={{ background: custom ? value : "conic-gradient(#f44336, #ffeb3b, #4caf50, #03a9f4, #9c27b0, #f44336)" }}
        >
          {custom ? null : <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-sm font-bold leading-none text-ink">+</span>}
        </button>
      </div>

      {open ? (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-line p-2.5">
          <label className="relative h-10 w-12 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-line" style={{ background: HEX.test(code) ? code : shown }}>
            <span className="sr-only">Pick a colour</span>
            <input type="color" value={HEX.test(code) ? code.toLowerCase() : shown.toLowerCase()} onChange={(e) => applyCode(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          </label>
          <input
            value={code}
            onChange={(e) => applyCode(e.target.value)}
            placeholder="#F68B1E"
            maxLength={7}
            spellCheck={false}
            autoCapitalize="characters"
            aria-label="Colour code"
            className={cn(field, "h-10 font-mono uppercase")}
          />
        </div>
      ) : null}
      {open && code.length > 1 && !HEX.test(code) ? <p className="mt-1.5 text-xs text-danger-600">Use a 6-character code, like #F68B1E.</p> : null}

      {check.light ? (
        <p className="mt-2 text-xs text-muted">
          {check.ink !== "#FFFFFF" ? "Light colour: buttons get dark text so they stay readable." : "Light colour: words in this colour are darkened slightly so they stay readable."}
        </p>
      ) : null}
    </div>
  );
}

const LOOKS: Record<StoreLook, { title: string; text: string }> = {
  boutique: { title: "Boutique", text: "Elegant serif headings, warm cream tones, numbered product cards." },
  mega: { title: "Mega store", text: "Busy and bold like Jumia: big search, category bar, rows of deals." },
  minimal: { title: "Modern minimal", text: "Clean white, big photos, simple cards. Lets products speak." },
};

const BUSINESS_LOOKS: Record<BusinessLook, { title: string; text: string; for: string }> = {
  professional: { title: "Professional", text: "Clean and trust first, with a booking card at the top.", for: "Plumbers, electricians, AC repair, cleaners, consultants" },
  bold: { title: "Bold", text: "Dark, big photos and strong type. Your work does the talking.", for: "Barbers, makeup artists, photographers, tailors, decorators" },
  friendly: { title: "Friendly", text: "Warm, soft colours and rounded cards. Feels personal.", for: "Caterers, cake makers, tutors, coaches, laundry" },
};

const PORTFOLIO_LOOKS: Record<PortfolioLook, { title: string; text: string; for: string }> = {
  studio: { title: "Studio", text: "Clean white, huge type and a big grid of your work.", for: "Designers, developers, agencies, architects" },
  showcase: { title: "Showcase", text: "Dark, with your work filling the screen.", for: "Photographers, videographers, artists, makeup artists" },
  editorial: { title: "Editorial", text: "Warm paper and serif type. Personal, with your story.", for: "Writers, coaches, consultants, speakers" },
};

/** A tiny drawing of each portfolio look. */
function PortfolioSwatch({ look }: { look: PortfolioLook }) {
  if (look === "showcase") {
    return (
      <span className="relative flex h-14 w-20 shrink-0 flex-col items-center justify-end gap-1 overflow-hidden rounded-md bg-[#050505] p-1.5 ring-1 ring-line">
        <span className="absolute inset-0 bg-gradient-to-b from-[#3a3a3e] to-transparent" />
        <span className="relative h-2 w-12 bg-white" />
        <span className="relative h-2 w-6 bg-[var(--swatch)]" />
      </span>
    );
  }
  if (look === "editorial") {
    return (
      <span className="flex h-14 w-20 shrink-0 items-center gap-1.5 rounded-md bg-[#F6F1E9] p-1.5 ring-1 ring-line">
        <span className="flex flex-1 flex-col gap-1">
          <span className="h-1.5 w-full rounded-full bg-[#1F1B16]" />
          <span className="h-1.5 w-2/3 rounded-full bg-[#1F1B16]" />
          <span className="mt-0.5 h-2.5 w-6 rounded-full bg-[var(--swatch)]" />
        </span>
        <span className="h-10 w-6 rounded-t-full bg-[#CDBFAA]" />
      </span>
    );
  }
  return (
    <span className="flex h-14 w-20 shrink-0 flex-col gap-1 rounded-md bg-white p-1.5 ring-1 ring-line">
      <span className="h-2 w-14 rounded-sm bg-[#0A0A0A]" />
      <span className="flex flex-1 gap-1">
        <span className="flex-1 rounded-sm bg-[#E7E5E4]" />
        <span className="flex-1 rounded-sm bg-[#E7E5E4]" />
        <span className="flex-1 rounded-sm bg-[var(--swatch)] opacity-70" />
      </span>
    </span>
  );
}

/** A tiny drawing of each business look. */
function BusinessSwatch({ look }: { look: BusinessLook }) {
  if (look === "bold") {
    return (
      <span className="flex h-14 w-20 shrink-0 flex-col justify-end gap-1 rounded-md bg-[#0B0B0C] p-1.5 ring-1 ring-line">
        <span className="h-2 w-12 bg-white" />
        <span className="h-2 w-9 bg-white" />
        <span className="mt-0.5 h-2.5 w-7 bg-[var(--swatch)]" />
      </span>
    );
  }
  if (look === "friendly") {
    return (
      <span className="flex h-14 w-20 shrink-0 items-center gap-1.5 rounded-md bg-[#FFF9F2] p-1.5 ring-1 ring-line">
        <span className="flex flex-1 flex-col gap-1">
          <span className="h-1.5 w-full rounded-full bg-[#2B2320]" />
          <span className="h-1.5 w-2/3 rounded-full bg-[#2B2320]" />
          <span className="mt-0.5 h-2.5 w-7 rounded-full bg-[var(--swatch)]" />
        </span>
        <span className="h-9 w-7 rounded-[10px] bg-[var(--swatch)] opacity-80" />
      </span>
    );
  }
  return (
    <span className="flex h-14 w-20 shrink-0 items-center gap-1.5 rounded-md bg-[#F4F6F9] p-1.5 ring-1 ring-line">
      <span className="flex flex-1 flex-col gap-1">
        <span className="h-1.5 w-full rounded-sm bg-[#0E1726]" />
        <span className="h-1.5 w-2/3 rounded-sm bg-[#0E1726]" />
        <span className="mt-0.5 h-2.5 w-7 rounded bg-[var(--swatch)]" />
      </span>
      <span className="flex h-9 w-7 flex-col justify-end rounded bg-[#CBD3DE] p-0.5">
        <span className="h-3 w-full rounded-sm bg-white" />
      </span>
    </span>
  );
}

/** A tiny drawing of each look, so owners can tell them apart at a glance. */
function LookSwatch({ look }: { look: StoreLook }) {
  if (look === "boutique") {
    return (
      <span className="flex h-14 w-20 shrink-0 flex-col justify-between rounded-md bg-[#FBF4EA] p-1.5 ring-1 ring-line">
        <span className="mx-auto h-1.5 w-8 rounded-sm bg-[#3A2418]" />
        <span className="flex gap-1">
          <span className="h-5 flex-1 bg-[#E6D6C3]" />
          <span className="h-5 flex-1 bg-[#E6D6C3]" />
          <span className="h-5 flex-1 bg-[#E6D6C3]" />
        </span>
        <span className="h-1.5 w-full bg-[#3A2418]" />
      </span>
    );
  }
  if (look === "mega") {
    return (
      <span className="flex h-14 w-20 shrink-0 flex-col gap-1 rounded-md bg-[#F1F1F3] p-1.5 ring-1 ring-line">
        <span className="h-1.5 w-full rounded-full bg-white ring-1 ring-[#F68B1E]" />
        <span className="h-1.5 w-full rounded-sm bg-[#F68B1E]" />
        <span className="grid flex-1 grid-cols-4 gap-0.5">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="rounded-sm bg-white" />
          ))}
        </span>
      </span>
    );
  }
  return (
    <span className="flex h-14 w-20 shrink-0 flex-col gap-1 rounded-md bg-white p-1.5 ring-1 ring-line">
      <span className="h-6 w-full bg-[#D9D9DC]" />
      <span className="flex gap-1">
        <span className="h-4 flex-1 bg-[#EDEDEF]" />
        <span className="h-4 flex-1 bg-[#EDEDEF]" />
      </span>
    </span>
  );
}

function DesignTab({ draft, options, edit, onType, name, shopPhoto, trades }: EditProps & { options: SiteOptions; onType: (t: SiteType) => void; name: string; shopPhoto: string | null; trades: { slug: string; name: string }[] }) {


  return (
    <>
      <Group title="Type and look" hint="What kind of website, and how it looks. You can switch any time without losing anything.">
      <div>
        <span className={label}>Type of website</span>
        <div className="grid gap-2">
          {options.types.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => draft.type !== t && onType(t)}
              className={cn("rounded-xl border p-3 text-left", draft.type === t ? "border-ink bg-sand" : "border-line hover:border-ink/30")}
            >
              <span className="flex items-center gap-2 text-sm font-bold">
                {TYPES[t].title}
                {options.autoType === t ? <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-brand-700">Suggested</span> : null}
              </span>
              <span className="mt-0.5 block text-xs text-muted">{TYPES[t].text}</span>
            </button>
          ))}
        </div>
      </div>

      {draft.type === "store" ? <ShopTemplatePicker draft={draft} options={options} onPick={(template) => edit({ template, heroDesign: null })} onHero={(heroDesign) => edit({ heroDesign })} /> : null}

      {draft.type === "store" && !draft.template ? (
        <div>
          <span className={label}>Store look</span>
          <div className="grid gap-2">
            {(options.storeLooks ?? ["boutique", "mega", "minimal"]).map((l) => {
              const on = (draft.store?.look ?? "minimal") === l;
              return (
                <button
                  key={l}
                  type="button"
                  onClick={() => edit({ store: { ...(draft.store ?? { look: "minimal", announcement: null, banners: [], policies: { shipping: null, returns: null, privacy: null, terms: null } }), look: l } })}
                  className={cn("flex items-center gap-3 rounded-xl border p-2.5 text-left", on ? "border-ink bg-sand" : "border-line hover:border-ink/30")}
                >
                  <LookSwatch look={l} />
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">{LOOKS[l].title}</span>
                    <span className="block text-xs text-muted">{LOOKS[l].text}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {draft.type === "business" ? (
        <TemplatePicker
          draft={draft}
          options={options}
          accent={options.colors.find((x) => x.key === draft.theme.color)?.hex ?? (draft.theme.color.startsWith("#") ? draft.theme.color : "#0B6B45")}
          onPick={(t) => edit(applyTemplate(draft, t))}
        />
      ) : null}

      {draft.type === "business" && draft.template && options.aiWrite ? <AiWriter draft={draft} trades={trades} onApply={edit} /> : null}

      {draft.type === "business" && !draft.template ? (
        <div>
          <span className={label}>Business look</span>
          <div className="grid gap-2" style={{ ["--swatch" as string]: options.colors.find((x) => x.key === draft.theme.color)?.hex ?? (draft.theme.color.startsWith("#") ? draft.theme.color : "#0B6B45") }}>
            {(options.businessLooks ?? ["professional", "bold", "friendly"]).map((l) => {
              const on = (draft.business?.look ?? "professional") === l;
              return (
                <button key={l} type="button" onClick={() => edit({ business: { look: l } })} className={cn("flex items-center gap-3 rounded-xl border p-2.5 text-left", on ? "border-ink bg-sand" : "border-line hover:border-ink/30")}>
                  <BusinessSwatch look={l} />
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">{BUSINESS_LOOKS[l].title}</span>
                    <span className="block text-xs text-muted">{BUSINESS_LOOKS[l].text}</span>
                    <span className="mt-0.5 block text-[11px] text-muted/80">Good for: {BUSINESS_LOOKS[l].for}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {draft.type === "portfolio" ? (
        <div>
          <span className={label}>Portfolio look</span>
          <div className="grid gap-2" style={{ ["--swatch" as string]: options.colors.find((x) => x.key === draft.theme.color)?.hex ?? (draft.theme.color.startsWith("#") ? draft.theme.color : "#0B6B45") }}>
            {(options.portfolioLooks ?? ["studio", "showcase", "editorial"]).map((l) => {
              const on = (draft.portfolio?.look ?? "studio") === l;
              return (
                <button key={l} type="button" onClick={() => edit({ portfolio: { look: l } })} className={cn("flex items-center gap-3 rounded-xl border p-2.5 text-left", on ? "border-ink bg-sand" : "border-line hover:border-ink/30")}>
                  <PortfolioSwatch look={l} />
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">{PORTFOLIO_LOOKS[l].title}</span>
                    <span className="block text-xs text-muted">{PORTFOLIO_LOOKS[l].text}</span>
                    <span className="mt-0.5 block text-[11px] text-muted/80">Good for: {PORTFOLIO_LOOKS[l].for}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      </Group>

      <Group title="Colour" hint="Used for buttons, links and highlights. Text stays readable whatever you pick.">
      <div>
        <ColourPicker value={draft.theme.color} colors={options.colors} onChange={(color) => edit({ theme: { ...draft.theme, color } })} />
      </div>
      </Group>

      {draft.type !== "store" ? (
        <Group title="Style" hint="Fonts, corners, buttons and more. Each starts as the template's own; change only what you want.">
          <StylePanel
            draft={draft}
            accent={options.colors.find((x) => x.key === draft.theme.color)?.hex ?? (draft.theme.color.startsWith("#") ? draft.theme.color : "#0B6B45")}
            onChange={(style) => edit({ theme: { ...draft.theme, ...style } })}
          />
        </Group>
      ) : null}

      {draft.type !== "store" ? (
        <Group title="Quick action button" hint="A one-tap button for customers: WhatsApp, a call, Instagram, or any link. Rename it and pick its colour.">
          <QuickActionEditor draft={draft} kinds={options.quickActions} onChange={(quickAction) => edit({ quickAction })} />
        </Group>
      ) : null}

      <Group title="Logo, name and tab icon">
      <div>
        <LogoMaker
          value={draft.brand}
          onChange={(brand) => edit({ brand })}
          shopName={name}
          shopPhoto={shopPhoto}
          accent={options.colors.find((x) => x.key === draft.theme.color)?.hex ?? (draft.theme.color.startsWith("#") ? draft.theme.color : "#0B6B45")}
          colors={options.colors.map((x) => x.hex)}
        />
      </div>


      </Group>


    </>
  );
}

function HeroPhotoEditor({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  return (
      <div>
        <span className={label}>Main photo</span>
        {options.photos.length ? (
          <div className="grid grid-cols-4 gap-2">
            {options.photos.map((p) => (
              <button key={p.id} type="button" onClick={() => edit({ heroPhotoId: draft.heroPhotoId === p.id ? null : p.id })} className={cn("aspect-square overflow-hidden rounded-xl", draft.heroPhotoId === p.id ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.url ? <img src={p.url} alt="" className="h-full w-full object-cover" /> : null}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">
            Add photos to your <Link href="/account/business/edit" className="font-semibold underline">business page</Link> to use one here.
          </p>
        )}
      </div>
  );
}

function GalleryEditor({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  return (
    <>
      {options.photos.length ? (
        <div>
          <p className="-mt-1 mb-2 text-xs text-muted">Tap photos to show them in a gallery (up to {options.limits.gallery}).</p>
          <div className="grid grid-cols-4 gap-2">
            {options.photos.map((p) => {
              const at = draft.gallery.indexOf(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    edit({ gallery: at >= 0 ? draft.gallery.filter((id) => id !== p.id) : draft.gallery.length < options.limits.gallery ? [...draft.gallery, p.id] : draft.gallery })
                  }
                  className={cn("relative aspect-square overflow-hidden rounded-xl", at >= 0 ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line opacity-70")}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.url ? <img src={p.url} alt="" className="h-full w-full object-cover" /> : null}
                  {at >= 0 ? <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">{at + 1}</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted">
          Add photos to your <Link href="/account/business/edit" className="font-semibold underline">business page</Link> to show them here.
        </p>
      )}
    </>
  );
}

/* Testimonials: name, role, quote, photo, stars, their social page. */
function TestimonialsTab({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  const list = draft.testimonials;
  const [uploading, setUploading] = useState<number | null>(null);
  const [error, setError] = useState("");

  function set(i: number, patch: Partial<SiteTestimonial>) {
    edit({ testimonials: list.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  }

  async function photo(i: number, file: File | undefined) {
    if (!file) return;
    setUploading(i);
    setError("");
    try {
      const up = await uploadSitePhoto(file);
      set(i, { photo: up.path, photoUrl: up.url });
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "We couldn't upload that photo.");
    } finally {
      setUploading(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Words from happy clients, with their photo and social page if they agree. We check these with your next review.</p>
      {list.map((t, i) => {
        const incomplete = !t.name.trim() || t.quote.trim().length < 10;
        return (
          <div key={i} className="space-y-2.5 rounded-xl border border-line p-3">
            <div className="flex items-center gap-3">
              <label className="relative flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-sand text-xs font-semibold text-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {t.photoUrl ? <img src={t.photoUrl} alt="" className="h-full w-full object-cover" /> : uploading === i ? "…" : "Photo"}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void photo(i, e.target.files?.[0])} />
              </label>
              <div className="grid min-w-0 flex-1 gap-2">
                <input value={t.name} maxLength={60} onChange={(e) => set(i, { name: e.target.value })} placeholder="Their name" className={field} />
                <input value={t.role ?? ""} maxLength={60} onChange={(e) => set(i, { role: e.target.value || null })} placeholder="Role or business (optional)" className={field} />
              </div>
            </div>
            <textarea value={t.quote} maxLength={400} rows={3} onChange={(e) => set(i, { quote: e.target.value })} placeholder="What they said about you" className="w-full rounded-[10px] border border-line-strong bg-card px-3.5 py-2.5 text-[15px] focus:border-ink/40 focus:outline-none" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted">Stars</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => set(i, { rating: t.rating === n ? null : n })} aria-label={`${n} stars`} className={cn("text-lg leading-none", (t.rating ?? 0) >= n ? "text-amber-500" : "text-line-strong")}>
                  ★
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <select
                value={t.social?.network ?? "instagram"}
                onChange={(e) => set(i, { social: { network: e.target.value as SocialKey, url: t.social?.url ?? null } })}
                className="h-11 rounded-[10px] border border-line-strong bg-card px-2 text-sm"
              >
                {options.socials.map((k) => (
                  <option key={k} value={k}>
                    {socialLabel[k]}
                  </option>
                ))}
              </select>
              <input value={t.social?.url ?? ""} onChange={(e) => set(i, { social: { network: t.social?.network ?? "instagram", url: e.target.value } })} placeholder="@handle or link (optional)" className={field} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted">{incomplete ? "Add a name and at least 10 characters to save this one." : ""}</span>
              <button type="button" onClick={() => edit({ testimonials: list.filter((_, j) => j !== i) })} className="text-sm font-semibold text-danger-600">
                Remove
              </button>
            </div>
          </div>
        );
      })}
      {error ? <p className="text-sm text-danger-600">{error}</p> : null}
      {list.length < options.limits.testimonials ? (
        <button type="button" onClick={() => edit({ testimonials: [...list, { name: "", role: null, quote: "", photo: null, photoUrl: null, rating: 5, social: null }] })} className={outline}>
          + Add a testimonial
        </button>
      ) : null}
    </div>
  );
}

/* Highlights, offers, FAQ and the closing band. */
const STYLES: Record<CollectionStyle, { title: string; text: string }> = {
  grid: { title: "Grid", text: "Neat rows of products" },
  carousel: { title: "Carousel", text: "One row people swipe" },
  banner: { title: "Banner", text: "Big photo, then products" },
  spotlight: { title: "Spotlight", text: "One star, others beside it" },
};

function StyleSketch({ style }: { style: CollectionStyle }) {
  const box = "rounded-[2px] bg-ink/25";
  return (
    <span className="flex h-10 w-14 shrink-0 flex-col gap-0.5 rounded-md bg-sand p-1 ring-1 ring-line">
      {style === "grid" ? (
        <span className="grid flex-1 grid-cols-3 gap-0.5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className={box} />
          ))}
        </span>
      ) : style === "carousel" ? (
        <span className="flex flex-1 gap-0.5 overflow-hidden">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn(box, "w-4 shrink-0")} />
          ))}
        </span>
      ) : style === "banner" ? (
        <>
          <span className="h-5 rounded-[2px] bg-ink/45" />
          <span className="grid flex-1 grid-cols-4 gap-0.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={box} />
            ))}
          </span>
        </>
      ) : (
        <span className="grid flex-1 grid-cols-2 gap-0.5">
          <span className="rounded-[2px] bg-ink/45" />
          <span className="grid grid-cols-2 gap-0.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={box} />
            ))}
          </span>
        </span>
      )}
    </span>
  );
}

const newId = () => Array.from({ length: 8 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join("");

/** Store: sections of their own. A name, a style, their products; they move with the other sections. */
function CollectionsEditor({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  const list = draft.collections ?? [];
  const limits = options.collectionLimits ?? { sections: 6, products: 12 };
  const styles = options.collectionStyles ?? (["grid", "carousel", "banner", "spotlight"] as CollectionStyle[]);
  const [open, setOpen] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  function setOne(id: string, patch: Partial<StoreCollection>) {
    edit({ collections: list.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  }

  function add() {
    const id = newId();
    const col: StoreCollection = { id, title: "New section", text: null, style: "grid", photo: null, photoUrl: null, button: null, products: [] };
    // It joins the page after the built-in shelves (or at the end), switched on.
    const sections = [...draft.sections];
    const at = sections.findIndex((x) => x.key === "about");
    sections.splice(at >= 0 ? at : sections.length, 0, { key: `col:${id}`, on: true });
    edit({ collections: [...list, col], sections });
    setOpen(id);
  }

  function remove(id: string) {
    if (!window.confirm("Delete this section? Your products stay in your shop.")) return;
    edit({ collections: list.filter((c) => c.id !== id), sections: draft.sections.filter((x) => x.key !== `col:${id}`) });
    if (open === id) setOpen(null);
  }

  async function photo(id: string, file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const up = await uploadSitePhoto(file);
      setOne(id, { photo: up.path, photoUrl: up.url });
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "We couldn't upload that photo.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <span className={label}>Your sections</span>
      <p className="-mt-1 mb-3 text-xs text-muted">Make your own: name it, pick products and a style. Move them up or down under Sections.</p>

      <div className="space-y-2">
        {list.map((c) => {
          const isOpen = open === c.id;
          return (
            <div key={c.id} className={cn("rounded-xl border", isOpen ? "border-ink" : "border-line")}>
              <button type="button" onClick={() => setOpen(isOpen ? null : c.id)} className="flex w-full items-center gap-3 p-2.5 text-left">
                <StyleSketch style={c.style} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{c.title || "New section"}</span>
                  <span className="block text-xs text-muted">
                    {STYLES[c.style].title} · {c.products.length} product{c.products.length === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="text-xs font-semibold text-brand-700">{isOpen ? "Done" : "Edit"}</span>
              </button>

              {isOpen ? (
                <div className="space-y-4 border-t border-line p-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold">Name</span>
                    <input value={c.title} maxLength={60} onChange={(e) => setOne(c.id, { title: e.target.value })} placeholder="e.g. Owambe Collection" className={field} />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold">
                      A short line <span className="font-normal text-muted">(optional)</span>
                    </span>
                    <input value={c.text ?? ""} maxLength={140} onChange={(e) => setOne(c.id, { text: e.target.value || null })} placeholder="e.g. Look your best at every party" className={field} />
                  </label>

                  <div>
                    <span className="mb-1.5 block text-xs font-semibold">Style</span>
                    <div className="grid grid-cols-2 gap-2">
                      {styles.map((st) => (
                        <button key={st} type="button" onClick={() => setOne(c.id, { style: st })} className={cn("flex items-center gap-2 rounded-lg border p-2 text-left", c.style === st ? "border-ink bg-sand" : "border-line hover:border-ink/30")}>
                          <StyleSketch style={st} />
                          <span className="min-w-0">
                            <span className="block text-xs font-bold">{STYLES[st].title}</span>
                            <span className="block text-[11px] leading-tight text-muted">{STYLES[st].text}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {c.style === "banner" ? (
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold">Banner photo</span>
                      <label className="relative flex h-28 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-sand text-xs font-semibold text-muted ring-1 ring-line">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {c.photoUrl ? <img src={c.photoUrl} alt="" className="h-full w-full object-cover" /> : uploading ? "Uploading…" : "Tap to upload a wide photo (we use the first product's photo until then)"}
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void photo(c.id, e.target.files?.[0])} />
                      </label>
                      {c.photo ? (
                        <button type="button" onClick={() => setOne(c.id, { photo: null, photoUrl: null })} className="text-xs font-semibold text-muted hover:text-danger-600">
                          Remove photo
                        </button>
                      ) : null}
                      <input value={c.button ?? ""} maxLength={24} onChange={(e) => setOne(c.id, { button: e.target.value || null })} placeholder="Button words, e.g. Shop the sale" className={field} />
                      {error ? <p className="text-xs text-danger-600">{error}</p> : null}
                    </div>
                  ) : null}

                  <div>
                    <span className="mb-1 block text-xs font-semibold">
                      Products · {c.products.length}/{limits.products}
                    </span>
                    <p className="mb-2 text-[11px] text-muted">Tap in the order you want them. Tap again to remove.{c.style === "spotlight" ? " The first one is the star." : ""}</p>
                    {options.listings.length ? (
                      <div className="grid max-h-[340px] grid-cols-3 gap-2 overflow-y-auto pr-1">
                        {options.listings.map((l) => {
                          const at = c.products.indexOf(l.id);
                          const full = at < 0 && c.products.length >= limits.products;
                          return (
                            <button
                              key={l.id}
                              type="button"
                              disabled={full}
                              onClick={() => setOne(c.id, { products: at >= 0 ? c.products.filter((x) => x !== l.id) : [...c.products, l.id] })}
                              className={cn("relative overflow-hidden rounded-lg text-left disabled:opacity-40", at >= 0 ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line")}
                            >
                              {l.photoUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element -- photos come from several hosts
                                <img src={l.photoUrl} alt="" className="aspect-square w-full object-cover" />
                              ) : (
                                <span className="block aspect-square w-full bg-sand" />
                              )}
                              {at >= 0 ? <span className="absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">{at + 1}</span> : null}
                              <span className="block truncate px-1 pb-1 pt-0.5 text-[10px] font-semibold">{l.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="rounded-lg bg-sand px-3 py-2 text-xs text-ink-3">Your products on sale will show here to pick from.</p>
                    )}
                    {!c.products.length ? <p className="mt-2 text-[11px] text-muted">A section with no products stays hidden on your page.</p> : null}
                  </div>

                  <button type="button" onClick={() => remove(c.id)} className="text-xs font-semibold text-muted hover:text-danger-600">
                    Delete this section
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {list.length < limits.sections ? (
        <button type="button" onClick={add} className={cn(outline, "mt-3 w-full")}>
          + Add a section
        </button>
      ) : (
        <p className="mt-3 text-xs text-muted">You have the most sections a page can have ({limits.sections}).</p>
      )}
    </div>
  );
}

/** Store: the products to feature, and the "Under ₦X" shelf. */
function FeaturedEditor({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  const max = options.limits.featured ?? 8;
  const picked = draft.featured;
  return (
      <div>
        <p className="-mt-1 mb-3 text-xs text-muted">
          Pick up to {max} to show first. Tap again to remove. {picked.length}/{max} picked.
        </p>
        {options.listings.length ? (
          <div className="grid max-h-[420px] grid-cols-3 gap-2 overflow-y-auto pr-1">
            {options.listings.map((l) => {
              const at = picked.indexOf(l.id);
              const full = at < 0 && picked.length >= max;
              return (
                <button
                  key={l.id}
                  type="button"
                  disabled={full}
                  onClick={() => edit({ featured: at >= 0 ? picked.filter((id) => id !== l.id) : [...picked, l.id] })}
                  className={cn("relative overflow-hidden rounded-xl text-left disabled:opacity-40", at >= 0 ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line")}
                >
                  {l.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- photos come from several hosts
                    <img src={l.photoUrl} alt="" className="aspect-square w-full object-cover" />
                  ) : (
                    <span className="block aspect-square w-full bg-sand" />
                  )}
                  {at >= 0 ? <span className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{at + 1}</span> : null}
                  <span className="block truncate px-1.5 pb-1.5 pt-1 text-[11px] font-semibold">{l.title}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl bg-sand px-3 py-2.5 text-sm text-ink-3">Your products on sale will show here to pick from.</p>
        )}
        <p className="mt-2 text-xs text-muted">Nothing picked? The Featured shelf stays hidden. New arrivals, Hot this week and Most viewed fill themselves.</p>
      </div>
  );
}

function DealsEditor({ draft, edit }: EditProps) {
  const [deals, setDeals] = useState(draft.dealsUnder ? String(draft.dealsUnder) : "");
  const dealsOn = draft.sections.find((x) => x.key === "deals")?.on ?? false;
  function setDealsAmount(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    setDeals(digits);
    const n = Number(digits);
    // Saved once it's a real amount (₦500 or more); empty switches the shelf off.
    if (!digits) edit({ dealsUnder: null, sections: draft.sections.map((x) => (x.key === "deals" ? { ...x, on: false } : x)) });
    else if (n >= 500) edit({ dealsUnder: n });
  }

  return (
      <div>
        <p className="-mt-1 mb-2 text-xs text-muted">A shelf of everything you sell below a price you choose.</p>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-ink-3">Under ₦</span>
          <input inputMode="numeric" value={deals ? Number(deals).toLocaleString("en-NG") : ""} onChange={(e) => setDealsAmount(e.target.value)} placeholder="10,000" className={cn(field, "w-36")} />
          <label className="ml-auto inline-flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={dealsOn}
              disabled={!draft.dealsUnder}
              onChange={(e) => edit({ sections: draft.sections.map((x) => (x.key === "deals" ? { ...x, on: e.target.checked } : x)) })}
              className="h-4 w-4 accent-ink"
            />
            Show it
          </label>
        </div>
        {deals && Number(deals) < 500 ? <p className="mt-1.5 text-xs text-danger-600">Enter ₦500 or more.</p> : null}
        {draft.dealsUnder ? <p className="mt-1.5 text-xs text-muted">Shows products under {naira(draft.dealsUnder)}{dealsOn ? "" : " once you tick Show it"}.</p> : null}
      </div>
  );
}

const EMPTY_STORE: StoreSettings = { look: "minimal", announcement: null, banners: [], policies: { shipping: null, returns: null, privacy: null, terms: null } };

/** Where a banner's button (or the announcement) goes: a choice list built from their shop. */
function LinkPicker({ value, onChange, options, allowNone = false }: { value: string | null; onChange: (v: string | null) => void; options: SiteOptions; allowNone?: boolean }) {
  return (
    <select value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} className={cn(field, "h-10 text-sm")}>
      {allowNone ? <option value="">Doesn&apos;t link anywhere</option> : null}
      <option value="products">All products</option>
      <option value="buynow">Buy now products</option>
      <option value="deals">Lowest prices first</option>
      {(options.categories ?? []).length ? (
        <optgroup label="A category">
          {(options.categories ?? []).map((c) => (
            <option key={c.slug} value={`category:${c.slug}`}>
              {c.name}
            </option>
          ))}
        </optgroup>
      ) : null}
      {options.listings.length ? (
        <optgroup label="One product">
          {options.listings.map((l) => (
            <option key={l.id} value={`product:${l.id}`}>
              {l.title.slice(0, 50)}
            </option>
          ))}
        </optgroup>
      ) : null}
    </select>
  );
}

/** The strip at the very top: a short message, e.g. "Free delivery in Ibadan this week". */
function AnnouncementEditor({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  const store = draft.store ?? EMPTY_STORE;
  const a = store.announcement;
  const set = (patch: Partial<{ text: string; link: string | null }>) => edit({ store: { ...store, announcement: { text: a?.text ?? "", link: a?.link ?? null, ...patch } } });

  return (
    <div>
      <span className={label}>Announcement bar</span>
      <p className="-mt-1 mb-2 text-xs text-muted">A short line across the top of every page. Leave it empty to hide it.</p>
      <input value={a?.text ?? ""} maxLength={90} onChange={(e) => set({ text: e.target.value })} placeholder="e.g. Free delivery in Ibadan this week" className={field} />
      {a?.text.trim() ? (
        <div className="mt-2">
          <LinkPicker value={a.link} onChange={(link) => set({ link })} options={options} allowNone />
        </div>
      ) : null}
    </div>
  );
}

/** The slides at the top of the store: a photo, words, a button and where it goes. */
function BannersEditor({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  const store = draft.store ?? EMPTY_STORE;
  const list = store.banners;
  const max = options.limits.banners ?? 5;
  const [uploading, setUploading] = useState<number | null>(null);
  const [error, setError] = useState("");

  const setList = (banners: StoreBanner[]) => edit({ store: { ...store, banners } });
  const setOne = (i: number, patch: Partial<StoreBanner>) => setList(list.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  function move(i: number, by: -1 | 1) {
    const j = i + by;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    setList(next);
  }

  async function photo(i: number, file: File | undefined) {
    if (!file) return;
    setUploading(i);
    setError("");
    try {
      const up = await uploadSitePhoto(file);
      setOne(i, { photo: up.path, photoUrl: up.url });
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "We couldn't upload that photo.");
    } finally {
      setUploading(null);
    }
  }

  return (
    <div>
      <span className={label}>Banner slides</span>
      <p className="-mt-1 mb-3 text-xs text-muted">Big photos at the top of your store that change every few seconds. Without any, we use your headline and a product photo.</p>
      <div className="space-y-3">
        {list.map((b, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-line p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Slide {i + 1}</span>
              <span className="flex items-center gap-1">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="flex h-7 w-7 items-center justify-center rounded-md text-ink-3 hover:bg-sand disabled:opacity-30">
                  ↑
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Move down" className="flex h-7 w-7 items-center justify-center rounded-md text-ink-3 hover:bg-sand disabled:opacity-30">
                  ↓
                </button>
                <button type="button" onClick={() => setList(list.filter((_, j) => j !== i))} aria-label="Remove slide" className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-sand hover:text-danger-600">
                  ✕
                </button>
              </span>
            </div>
            <label className="relative flex h-32 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-sand text-center text-xs font-semibold text-muted ring-1 ring-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {b.photoUrl ? <img src={b.photoUrl} alt="" className="h-full w-full object-cover" /> : uploading === i ? "Uploading…" : "Tap to upload a wide photo"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void photo(i, e.target.files?.[0])} />
            </label>
            {!b.photo ? <p className="text-[11px] text-muted">This slide shows once it has a photo.</p> : null}
            <input value={b.title ?? ""} maxLength={60} onChange={(e) => setOne(i, { title: e.target.value || null })} placeholder="Big words, e.g. The New Season Edit" className={field} />
            <input value={b.text ?? ""} maxLength={140} onChange={(e) => setOne(i, { text: e.target.value || null })} placeholder="A short line (optional)" className={field} />
            <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2">
              <input value={b.button ?? ""} maxLength={24} onChange={(e) => setOne(i, { button: e.target.value || null })} placeholder="Button: Shop now" className={cn(field, "h-10 text-sm")} />
              <LinkPicker value={b.link ?? "products"} onChange={(link) => setOne(i, { link })} options={options} />
            </div>
          </div>
        ))}
      </div>
      {error ? <p className="mt-2 text-xs text-danger-600">{error}</p> : null}
      {list.length < max ? (
        <button type="button" onClick={() => setList([...list, { photo: "", photoUrl: null, title: null, text: null, button: null, link: "products" }])} className={cn(outline, "mt-3 w-full")}>
          + Add a slide
        </button>
      ) : (
        <p className="mt-2 text-xs text-muted">You have the most slides ({max}).</p>
      )}
    </div>
  );
}

const POLICY_NAMES: Record<PolicyKey, string> = { shipping: "Shipping", returns: "Returns", privacy: "Privacy", terms: "Terms" };

/** Shipping, Returns, Privacy and Terms: their own words, or our starter text. */
function PoliciesEditor({ draft, edit }: EditProps) {
  const store = draft.store ?? EMPTY_STORE;
  const [open, setOpen] = useState<PolicyKey | null>(null);
  const setOne = (k: PolicyKey, v: string | null) => edit({ store: { ...store, policies: { ...store.policies, [k]: v } } });

  return (
    <div>
      <span className={label}>Policy pages</span>
      <p className="-mt-1 mb-3 text-xs text-muted">Shown in your store&apos;s footer. We&apos;ve written starter text from how Rezlify protects buyers; change it to match how you work.</p>
      <div className="space-y-2">
        {(Object.keys(POLICY_NAMES) as PolicyKey[]).map((k) => {
          const own = store.policies[k];
          const isOpen = open === k;
          return (
            <div key={k} className={cn("rounded-xl border", isOpen ? "border-ink" : "border-line")}>
              <button type="button" onClick={() => setOpen(isOpen ? null : k)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left">
                <span className="text-sm font-semibold">{POLICY_NAMES[k]}</span>
                <span className="text-xs text-muted">{own ? "Your words" : "Starter text"} · {isOpen ? "Done" : "Edit"}</span>
              </button>
              {isOpen ? (
                <div className="space-y-2 border-t border-line p-3">
                  <textarea
                    rows={8}
                    maxLength={6000}
                    value={own ?? store.policyText?.[k] ?? ""}
                    onChange={(e) => setOne(k, e.target.value.trim() ? e.target.value : null)}
                    className="w-full rounded-[10px] border border-line-strong bg-card px-3.5 py-2.5 text-[14px] leading-relaxed focus:border-ink/40 focus:outline-none"
                  />
                  {own ? (
                    <button type="button" onClick={() => setOne(k, null)} className="text-xs font-semibold text-muted hover:text-ink">
                      Go back to the starter text
                    </button>
                  ) : (
                    <p className="text-[11px] text-muted">Edit the text to make it yours.</p>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HighlightsEditor({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  return (
      <div>
        <p className="-mt-1 mb-2 text-xs text-muted">Big numbers under your headline, like &ldquo;6+&rdquo; years in business.</p>
        {draft.highlights.map((h, i) => (
          <div key={i} className="mb-2 flex gap-2">
            <input value={h.value} maxLength={12} onChange={(e) => edit({ highlights: draft.highlights.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} placeholder="500+" className={cn(field, "w-24")} />
            <input value={h.label} maxLength={40} onChange={(e) => edit({ highlights: draft.highlights.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} placeholder="happy clients" className={field} />
            <button type="button" aria-label="Remove" onClick={() => edit({ highlights: draft.highlights.filter((_, j) => j !== i) })} className="px-2 text-muted hover:text-danger-600">
              ✕
            </button>
          </div>
        ))}
        {draft.highlights.length < options.limits.highlights ? (
          <button type="button" onClick={() => edit({ highlights: [...draft.highlights, { value: "", label: "" }] })} className="text-sm font-semibold text-brand-700">
            + Add a highlight
          </button>
        ) : null}
      </div>
  );
}

function OfferingsEditor({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  return (
      <div>
        <p className="-mt-1 mb-2 text-xs text-muted">Your own offer cards, with a price if you like.</p>
        {draft.offerings.map((o, i) => (
          <div key={i} className="mb-3 space-y-2 rounded-xl border border-line p-3">
            <input value={o.title} maxLength={60} onChange={(e) => edit({ offerings: draft.offerings.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} placeholder="e.g. Logo design" className={field} />
            <textarea value={o.description ?? ""} maxLength={240} rows={2} onChange={(e) => edit({ offerings: draft.offerings.map((x, j) => (j === i ? { ...x, description: e.target.value || null } : x)) })} placeholder="A line or two about it" className="w-full rounded-[10px] border border-line-strong bg-card px-3.5 py-2.5 text-[15px] focus:border-ink/40 focus:outline-none" />
            <div className="flex items-center gap-2">
              <input value={o.price ?? ""} inputMode="numeric" onChange={(e) => edit({ offerings: draft.offerings.map((x, j) => (j === i ? { ...x, price: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null } : x)) })} placeholder="Price in ₦ (optional)" className={field} />
              <label className="flex shrink-0 items-center gap-1.5 text-sm">
                <input type="checkbox" checked={o.from} onChange={(e) => edit({ offerings: draft.offerings.map((x, j) => (j === i ? { ...x, from: e.target.checked } : x)) })} className="h-4 w-4 accent-[var(--color-ink)]" />
                &ldquo;From&rdquo;
              </label>
              <button type="button" onClick={() => edit({ offerings: draft.offerings.filter((_, j) => j !== i) })} className="shrink-0 px-1 text-sm font-semibold text-danger-600">
                Remove
              </button>
            </div>
          </div>
        ))}
        {draft.offerings.length < options.limits.offerings ? (
          <button type="button" onClick={() => edit({ offerings: [...draft.offerings, { title: "", description: null, price: null, from: false }] })} className="text-sm font-semibold text-brand-700">
            + Add an offer
          </button>
        ) : null}
      </div>
  );
}

function FaqEditor({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  return (
      <div>
        {draft.faq.map((f, i) => (
          <div key={i} className="mb-3 space-y-2 rounded-xl border border-line p-3">
            <input value={f.q} maxLength={120} onChange={(e) => edit({ faq: draft.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} placeholder="Question" className={field} />
            <textarea value={f.a} maxLength={600} rows={2} onChange={(e) => edit({ faq: draft.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })} placeholder="Answer" className="w-full rounded-[10px] border border-line-strong bg-card px-3.5 py-2.5 text-[15px] focus:border-ink/40 focus:outline-none" />
            <button type="button" onClick={() => edit({ faq: draft.faq.filter((_, j) => j !== i) })} className="text-sm font-semibold text-danger-600">
              Remove
            </button>
          </div>
        ))}
        {draft.faq.length < options.limits.faq ? (
          <button type="button" onClick={() => edit({ faq: [...draft.faq, { q: "", a: "" }] })} className="text-sm font-semibold text-brand-700">
            + Add a question
          </button>
        ) : null}
      </div>
  );
}

function CtaEditor({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  const ctaLabels: Record<string, string> = { whatsapp: "Chat on WhatsApp", book: "Book on Rezlify", shop: "Shop on Rezlify", call: "Call" };
  return (
      <div>
        <p className="-mt-1 mb-2 text-xs text-muted">A bold line near the end of your page with one button. Leave the title empty to hide it.</p>
        <input value={draft.cta?.title ?? ""} maxLength={80} onChange={(e) => edit({ cta: { title: e.target.value, text: draft.cta?.text ?? null, button: draft.cta?.button ?? "whatsapp" } })} placeholder="e.g. Ready to look the part?" className={field} />
        <input value={draft.cta?.text ?? ""} maxLength={160} onChange={(e) => edit({ cta: { title: draft.cta?.title ?? "", text: e.target.value || null, button: draft.cta?.button ?? "whatsapp" } })} placeholder="A short line under it (optional)" className={cn(field, "mt-2")} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {options.ctaButtons.map((b) => (
            <button key={b} type="button" onClick={() => edit({ cta: { title: draft.cta?.title ?? "", text: draft.cta?.text ?? null, button: b } })} className={cn("h-8 rounded-full px-3 text-xs font-semibold", (draft.cta?.button ?? "whatsapp") === b ? "bg-ink text-white" : "bg-card ring-1 ring-line")}>
              {ctaLabels[b]}
            </button>
          ))}
        </div>
      </div>
  );
}

function HeadlineEditor({ draft, edit }: EditProps) {
  return (
      <label className="block">
        <span className={label}>Headline</span>
        <input value={draft.headline ?? ""} maxLength={80} onChange={(e) => edit({ headline: e.target.value })} placeholder="e.g. Brand kits that make small businesses look big" className={field} />
        <span className="mt-1 block text-xs text-muted">Leave empty to show your business name.</span>
      </label>
  );
}

function AboutEditor({ draft, edit }: EditProps) {
  return (
      <label className="block">
        <textarea value={draft.about ?? ""} maxLength={1500} rows={6} onChange={(e) => edit({ about: e.target.value })} className="w-full rounded-[10px] border border-line-strong bg-card px-3.5 py-2.5 text-[15px] focus:border-ink/40 focus:outline-none" />
        <span className="mt-1 block text-right text-xs text-muted">{(draft.about ?? "").length}/1500</span>
      </label>
  );
}

function SeoEditor({ draft, edit }: EditProps) {
  return (
      <div>
        <p className="mb-1 text-xs text-muted">What people see when your link shows on Google or is shared on WhatsApp. Leave empty to use your headline and about.</p>
        <label className="mt-2 block">
          <span className="mb-1 block text-xs font-semibold text-muted">Title</span>
          <input value={draft.seo.title ?? ""} maxLength={60} onChange={(e) => edit({ seo: { ...draft.seo, title: e.target.value } })} placeholder="Your business name and what you do" className={field} />
        </label>
        <label className="mt-2 block">
          <span className="mb-1 block text-xs font-semibold text-muted">Description</span>
          <input value={draft.seo.description ?? ""} maxLength={160} onChange={(e) => edit({ seo: { ...draft.seo, description: e.target.value } })} placeholder="One sentence about what you offer" className={field} />
        </label>
      </div>
  );
}


/** What fills itself from Rezlify, for sections with nothing to type. */
const AUTO_NOTE: Partial<Record<string, string>> = {
  services: "Fills itself from the trades on your business page.",
  packages: "Your fixed-price packages on Rezlify.",
  portfolio: "Your projects on Rezlify. Add or change them on your business page.",
  products: "Your products on sale on Rezlify.",
  reviews: "Reviews from customers who paid through Rezlify. They update by themselves.",
  lawyer: "From your lawyer profile on Rezlify.",
  categories: "Your categories, with how many products in each.",
  new: "Your newest products, filled automatically.",
  hot: "What people looked at most this week.",
  buynow: "Products people can pay for online.",
  popular: "Your most viewed products.",
};

/** A group in a tab: a title, a line about it, and its controls. */
function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 border-t border-line pt-5 first:border-t-0 first:pt-0">
      <div>
        <h3 className="text-[15px] font-extrabold">{title}</h3>
        {hint ? <p className="mt-0.5 text-xs text-muted">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

/**
 * The page, top to bottom: the top of the page, then every section in order. Tap a section to
 * edit what's in it; tick to show it; arrows to move it.
 */
function PageTab({ draft, edit, options, goTo, open, setOpen, pickPhoto, shopPage }: EditProps & { options: SiteOptions; goTo: (t: Tab) => void; open: string | null; setOpen: (k: string | null) => void; pickPhoto: (slot: string) => void; shopPage: ShopPage | null }) {
  const list = draft.sections;
  const isStore = draft.type === "store";
  function move(i: number, by: -1 | 1) {
    const next = [...list];
    const j = i + by;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    edit({ sections: next });
  }
  const props = { draft, edit, options };

  function body(key: string): React.ReactNode {
    switch (key) {
      case "about":
        return <AboutEditor draft={draft} edit={edit} />;
      case "highlights":
        return <HighlightsEditor {...props} />;
      case "offerings":
        return <OfferingsEditor {...props} />;
      case "gallery":
        return <GalleryEditor {...props} />;
      case "testimonials":
        return <TestimonialsTab {...props} />;
      case "faq":
        return <FaqEditor {...props} />;
      case "products":
      case "portfolio":
      case "packages":
      case "reviews":
      case "services": {
        if (!draft.template) return <p className="text-sm text-muted">{AUTO_NOTE[key] ?? "Fills itself from Rezlify."}</p>;
        const shop = shopPage?.shop;
        const lists: Record<string, { items: PickItem[]; noun: string }> = {
          products: { noun: "product", items: options.listings.map((l) => ({ id: l.id, title: l.title, sub: `₦${Math.round(l.price / 100).toLocaleString("en-NG")}`, photo: l.photoUrl })) },
          portfolio: { noun: "project", items: (shop?.portfolio ?? []).map((p) => ({ id: p.id, title: p.title, sub: p.trade?.name ?? null, photo: p.photos[0]?.url ?? null })) },
          packages: { noun: "package", items: (shop?.packages ?? []).map((p) => ({ id: p.id, title: p.title, sub: `₦${p.price.toLocaleString("en-NG")}` })) },
          reviews: { noun: "review", items: (options.reviews ?? []).map((r) => ({ id: r.id, title: `“${r.comment}”`, sub: `${"★".repeat(r.rating)} ${r.name}${r.trade ? ` · ${r.trade}` : ""}` })) },
          services: { noun: "service", items: [shop?.artisan?.trade, ...(shop?.artisan?.extraTrades ?? [])].filter(Boolean).map((t) => ({ id: t!.slug, title: t!.name })) },
        };
        const auto: Record<string, number> = { products: 10, portfolio: 9, packages: 3, reviews: 3, services: 5 };
        const { items, noun } = lists[key];
        return (
          <>
            {key === "reviews" ? <p className="-mb-1 text-xs text-muted">Real reviews from customers who paid through Rezlify. Choose which to feature; the words can&apos;t be changed.</p> : null}
            <ItemPicker
              items={items}
              value={draft.picks?.[key as "products"]}
              auto={auto[key]}
              limit={options.pickLimits?.[key as "products"] ?? 10}
              noun={noun}
              onChange={(ids) => {
                const picks = { ...(draft.picks ?? {}) };
                if (ids) picks[key as "products"] = ids;
                else delete picks[key as "products"];
                edit({ picks });
              }}
            />
          </>
        );
      }
      case "steps":
        return <StepsEditor draft={draft} options={options} onChange={(steps) => edit({ steps })} />;
      case "areas":
        return <AreasEditor draft={draft} options={options} onChange={(areas) => edit({ areas })} />;
      case "request":
        return (
          <>
            <p className="text-sm text-muted">
              A form customers fill in to ask for a quote. Each request is saved in{" "}
              <Link href="/account/website/requests" className="font-semibold text-brand-700 hover:underline">
                Requests
              </Link>{" "}
              and emailed to you. Customers can also send it to your WhatsApp.
            </p>
            <PriceListEditor value={draft.priceList} onChange={(priceList) => edit({ priceList })} />
          </>
        );
      case "cta":
        return <CtaEditor {...props} />;
      case "featured":
        return <FeaturedEditor {...props} />;
      case "deals":
        return <DealsEditor draft={draft} edit={edit} />;
      case "contact":
        return (
          <p className="text-sm text-muted">
            Your WhatsApp, phone, email and opening hours.{" "}
            <button type="button" onClick={() => goTo("contact")} className="font-semibold text-brand-700 hover:underline">
              Edit them in Contact
            </button>
          </p>
        );
      default:
        if (key.startsWith("col:")) return <p className="text-sm text-muted">Edit it under Your own sections, below.</p>;
        return <p className="text-sm text-muted">{AUTO_NOTE[key] ?? "Fills itself from Rezlify."}</p>;
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Your page from top to bottom. Tap a part to change what&apos;s in it, tick it to show it, and use the arrows to move it.</p>

      {/* The top of the page */}
      <div id="part-top" className={cn("scroll-mt-4 rounded-xl border", open === "top" ? "border-ink/25" : "border-line")}>
        <button type="button" onClick={() => setOpen(open === "top" ? null : "top")} className="flex w-full items-center gap-3 px-3 py-3 text-left">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sand text-sm">★</span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">Top of the page</span>
            <span className="block truncate text-xs text-muted">{isStore ? "Announcement, banner slides and headline" : "Headline and main photo"}</span>
          </span>
          <span className={cn("text-muted transition-transform", open === "top" && "rotate-180")}>⌄</span>
        </button>
        {open === "top" ? (
          <div className="space-y-5 border-t border-line p-3">
            {isStore ? <AnnouncementEditor {...props} /> : null}
            {isStore ? <BannersEditor {...props} /> : null}
            <DesignPicker draft={draft} options={options} k="top" onChange={(heroDesign) => edit({ heroDesign })} />
            <HeadlineEditor draft={draft} edit={edit} />
            {draft.template ? <HeroPhotos draft={draft} onPick={pickPhoto} onShade={(heroShade) => edit({ heroShade })} /> : <HeroPhotoEditor {...props} />}
            {draft.template ? <BadgesEditor draft={draft} options={options} onChange={(badges) => edit({ badges })} /> : null}
            {draft.template ? <TrustToggles draft={draft} onChange={(texts) => edit({ texts })} /> : null}
            <ResetWords draft={draft} prefixes={["hero", "form", "header", "nav", "footer"]} onChange={(texts) => edit({ texts })} />
          </div>
        ) : null}
      </div>

      <ul className="space-y-2">
        {list.map((s, i) => {
          const isOpen = open === s.key;
          return (
            <li key={s.key} id={`part-${s.key}`} className={cn("scroll-mt-4 rounded-xl border", isOpen ? "border-ink/25" : "border-line", !s.on && "bg-paper")}>
              <div className="flex items-center gap-1.5 px-2 py-1.5">
                <input
                  type="checkbox"
                  checked={s.on}
                  aria-label={`Show ${sectionName(s.key, draft)}`}
                  onChange={(e) => edit({ sections: list.map((x) => (x.key === s.key ? { ...x, on: e.target.checked } : x)) })}
                  className="ml-1 h-4 w-4 shrink-0 accent-[var(--color-ink)]"
                />
                <button type="button" onClick={() => setOpen(isOpen ? null : s.key)} className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-sand">
                  <span className={cn("min-w-0 flex-1 truncate text-sm font-semibold", !s.on && "text-muted")}>{sectionName(s.key, draft)}</span>
                  <span className={cn("text-muted transition-transform", isOpen && "rotate-180")}>⌄</span>
                </button>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-sand disabled:opacity-30">
                  ↑
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Move down" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-sand disabled:opacity-30">
                  ↓
                </button>
              </div>
              {isOpen ? (
                <div className="space-y-4 border-t border-line p-3">
                  <DesignPicker draft={draft} options={options} k={s.key} onChange={(design) => edit({ sections: list.map((x) => (x.key === s.key ? (design ? { ...x, design } : { key: x.key, on: x.on }) : x)) })} />
                  {body(s.key)}
                  <ResetWords draft={draft} prefixes={[s.key]} onChange={(texts) => edit({ texts })} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {/* Stores: make sections of their own right here */}
      {isStore ? (
        <div className="mt-4 border-t border-line pt-5">
          <CollectionsEditor {...props} />
        </div>
      ) : null}
    </div>
  );
}

/** Address, own domain, how the link looks when shared, and a store's policy pages. */
function SettingsTab({ draft, edit, site, onChange }: EditProps & { site: MySite; onChange: (s: MySite) => void }) {
  return (
    <>
      <Group title="Web address" hint="Where people find your page, and your own domain if you have one.">
        <AddressTab site={site} onChange={onChange} />
      </Group>
      <Group title="On Google and WhatsApp">
        <SeoEditor draft={draft} edit={edit} />
      </Group>
      {draft.type === "store" ? (
        <Group title="Store policies">
          <PoliciesEditor draft={draft} edit={edit} />
        </Group>
      ) : null}
    </>
  );
}

function ContactTab({ draft, options, edit }: EditProps & { options: SiteOptions }) {
  const c = draft.contact;
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className={label}>WhatsApp</span>
          <input value={c.whatsapp ?? ""} inputMode="tel" onChange={(e) => edit({ contact: { ...c, whatsapp: e.target.value } })} placeholder="0803 123 4567" className={field} />
        </label>
        <label className="block">
          <span className={label}>Phone</span>
          <input value={c.phone ?? ""} inputMode="tel" onChange={(e) => edit({ contact: { ...c, phone: e.target.value } })} placeholder="0803 123 4567" className={field} />
        </label>
      </div>
      <label className="block">
        <span className={label}>Email</span>
        <input value={c.email ?? ""} type="email" onChange={(e) => edit({ contact: { ...c, email: e.target.value } })} className={field} />
      </label>
      <label className="block">
        <span className={label}>Opening hours</span>
        <input value={c.hours ?? ""} maxLength={200} onChange={(e) => edit({ contact: { ...c, hours: e.target.value } })} placeholder="Mon to Sat, 9am to 6pm" className={field} />
      </label>
      <label className="flex items-center gap-2.5 text-sm font-semibold">
        <input type="checkbox" checked={c.showAddress} onChange={(e) => edit({ contact: { ...c, showAddress: e.target.checked } })} className="h-4 w-4 accent-[var(--color-ink)]" />
        Show my business address
      </label>
      <div>
        <span className={label}>Social pages</span>
        <div className="space-y-2">
          {options.socials.map((k) => (
            <input key={k} value={draft.socials[k] ?? ""} onChange={(e) => edit({ socials: { ...draft.socials, [k]: e.target.value } })} placeholder={`${socialLabel[k]}: @username or link`} className={field} />
          ))}
        </div>
      </div>
    </>
  );
}

/** The held name was released after 12 hours: offer it back in one tap (if nobody took it), or another. */
function ReleasedName({ site, onChange, onChoose }: { site: MySite; onChange: (s: MySite) => void; onChoose: () => void }) {
  const old = site.releasedName ?? null;
  const [free, setFree] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!old) return;
    let live = true;
    checkSiteName(old)
      .then((r) => live && setFree(r.available))
      .catch(() => live && setFree(null));
    return () => {
      live = false;
    };
  }, [old]);

  async function takeBack() {
    if (!old) return;
    setBusy(true);
    setError("");
    try {
      onChange((await renameSite(old)).data);
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "We couldn't get it back. Choose another name.");
      setFree(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
      <p>
        {old ? (
          <>
            <span className="font-semibold">{old}.rezlify.com</span> was released because the page wasn&apos;t sent for review within 12 hours. Your work is all still here.
          </>
        ) : (
          "Your address was released because the page wasn't sent for review within 12 hours. Your work is all still here."
        )}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {old && free ? (
          <button type="button" disabled={busy} onClick={() => void takeBack()} className="inline-flex h-9 items-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? "Taking it back…" : `Take back ${old}.rezlify.com`}
          </button>
        ) : null}
        <button type="button" onClick={onChoose} className="inline-flex h-9 items-center rounded-[10px] border border-amber-300 bg-white px-4 text-sm font-semibold">
          {old && free ? "Choose another" : "Choose an address"}
        </button>
      </div>
      {old && free === false && !error ? <p className="mt-1.5 text-xs">Someone else took it. Choose another name.</p> : null}
      {error ? <p className="mt-1.5 text-xs text-danger-600">{error}</p> : null}
      <p className="mt-1.5 text-xs">Send it for review once it has an address, so it&apos;s yours for good.</p>
    </div>
  );
}

function AddressTab({ site, onChange }: { site: MySite; onChange: (s: MySite) => void }) {
  const [name, setName] = useState(site.requestedName ?? site.name ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await renameSite(name.trim().toLowerCase());
      onChange(r.data);
      setMsg({ ok: true, text: r.message });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof SiteError ? e.message : "We couldn't change it." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div>
        <span className={label}>Your address</span>
        <NameField value={name} onChange={setName} current={site.requestedName ?? site.name} />
      </div>
      {site.requestedName ? <p className="text-sm text-muted">Changing to {site.requestedName}.rezlify.com once your next version is approved.</p> : null}
      {site.previousName ? <p className="text-sm text-muted">{site.previousName}.rezlify.com forwards here for a while.</p> : null}
      <button type="button" disabled={busy || name.trim().toLowerCase() === (site.requestedName ?? site.name)} onClick={() => void save()} className={outline}>
        {busy ? "Saving…" : "Use this address"}
      </button>
      {msg ? <p className={cn("text-sm font-medium", msg.ok ? "text-brand-700" : "text-danger-600")}>{msg.text}</p> : null}
      <DomainBox site={site} />
    </>
  );
}

/** Their own domain: connect it, copy the DNS records, and see when it works. Free. */
function DomainBox({ site }: { site: MySite }) {
  const [status, setStatus] = useState<SiteDomain | null>(null);
  const [domain, setDomain] = useState(site.domain?.name ?? "");
  const [busy, setBusy] = useState<"" | "connect" | "check" | "remove">("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState("");

  const check = useCallback(async (quiet = false) => {
    if (!quiet) setBusy("check");
    try {
      const r = await fetchSiteDomain();
      setStatus(r.data);
      if (!quiet) setMsg(r.data.state === "connected" ? { ok: true, text: "It's working." } : { ok: false, text: "Not working yet. DNS changes can take up to a few hours; we'll email you when it works." });
    } catch (e) {
      if (!quiet) setMsg({ ok: false, text: e instanceof SiteError ? e.message : "We couldn't check right now." });
    } finally {
      if (!quiet) setBusy("");
    }
  }, []);

  useEffect(() => {
    void check(true);
  }, [check]);

  async function connect() {
    setBusy("connect");
    setMsg(null);
    try {
      const r = await connectSiteDomain(domain.trim());
      setStatus(r.data);
      setDomain(r.data.domain ?? "");
      if (r.message) setMsg({ ok: true, text: r.message });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof SiteError ? e.message : "We couldn't connect that domain." });
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    if (!window.confirm(`Remove ${status?.domain}? Your page stays at ${site.url?.replace("https://", "")}.`)) return;
    setBusy("remove");
    setMsg(null);
    try {
      const r = await removeSiteDomain();
      setStatus(r.data);
      setDomain("");
      if (r.message) setMsg({ ok: true, text: r.message });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof SiteError ? e.message : "We couldn't remove it." });
    } finally {
      setBusy("");
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      window.setTimeout(() => setCopied(""), 1500);
    } catch {
      /* the value is on screen to copy by hand */
    }
  }

  if (status && !status.available) {
    return (
      <div className="rounded-xl bg-paper p-3 text-sm text-muted">
        <p className="font-semibold text-ink">Your own domain</p>
        <p className="mt-0.5">Connecting a domain you own (like yourbusiness.com) is coming soon. It&apos;s included at no extra cost.</p>
      </div>
    );
  }

  const connected = status?.state === "connected";

  return (
    <div className="space-y-3 rounded-xl border border-line p-3.5">
      <div>
        <p className="text-sm font-semibold">Your own domain</p>
        <p className="mt-0.5 text-xs text-muted">Use a domain you already own, like yourbusiness.com or shop.yourbusiness.com. Free, with a secure connection.</p>
      </div>

      {status?.domain ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 truncate font-semibold">{status.domain}</span>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", connected ? "bg-primary-soft text-brand-700" : "bg-amber-100 text-amber-900")}>{connected ? "Connected" : "Waiting for DNS"}</span>
          {connected && status.url ? (
            status.live ? (
              <a href={status.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-700 hover:underline">
                Open
              </a>
            ) : (
              <span className="text-xs text-muted">Shows there once your page is live</span>
            )
          ) : null}
        </div>
      ) : (
        <div className="flex gap-2">
          <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="yourbusiness.com" autoCapitalize="none" spellCheck={false} className={cn(field, "min-w-0 flex-1")} />
          <button type="button" disabled={busy !== "" || domain.trim().length < 4} onClick={() => void connect()} className={outline}>
            {busy === "connect" ? "Connecting…" : "Connect"}
          </button>
        </div>
      )}

      {status?.domain && !connected && status.records.length ? (
        <div className="space-y-2">
          <p className="text-xs text-muted">
            Where you bought the domain (Namecheap, GoDaddy, Whogohost…), open its <span className="font-semibold text-ink">DNS settings</span> and add these records. Remove any
            other A or CNAME records with the same name.
          </p>
          <div className="overflow-hidden rounded-lg border border-line">
            {status.records.map((r) => (
              <div key={`${r.type}${r.name}`} className="grid grid-cols-[52px_64px_minmax(0,1fr)] items-center gap-2 border-b border-line px-2.5 py-2 text-xs last:border-b-0">
                <span className="font-bold">{r.type}</span>
                <span className="truncate font-mono">{r.name}</span>
                <button type="button" onClick={() => void copy(r.value)} title={r.purpose} className="flex min-w-0 items-center justify-between gap-2 rounded-md bg-sand px-2 py-1 text-left font-mono hover:bg-line">
                  <span className="truncate">{r.value}</span>
                  <span className="shrink-0 font-sans text-[10px] font-semibold text-muted">{copied === r.value ? "Copied" : "Copy"}</span>
                </button>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted">&ldquo;@&rdquo; means the domain itself. It usually works within an hour; we&apos;ll email you when it does.</p>
        </div>
      ) : null}

      {status?.domain ? (
        <div className="flex flex-wrap gap-2">
          {!connected ? (
            <button type="button" disabled={busy !== ""} onClick={() => void check()} className={outline}>
              {busy === "check" ? "Checking…" : "Check now"}
            </button>
          ) : null}
          <button type="button" disabled={busy !== ""} onClick={() => void remove()} className="text-sm font-semibold text-muted hover:text-danger-600">
            {busy === "remove" ? "Removing…" : "Remove domain"}
          </button>
        </div>
      ) : null}

      {msg ? <p className={cn("text-sm font-medium", msg.ok ? "text-brand-700" : "text-danger-600")}>{msg.text}</p> : null}
    </div>
  );
}

/* --------------------------------- payment --------------------------------- */

function PaymentBox({ site, onChange }: { site: MySite; onChange: (s: MySite) => void }) {
  const p = site.payment;
  const [open, setOpen] = useState(false);
  const [payer, setPayer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const renewSoon = site.paidUntil && new Date(`${site.paidUntil}T23:59:59+01:00`).getTime() - Date.now() < 14 * 86_400_000;

  if (!site.published) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-card p-4 text-sm text-muted">
        <p className="font-semibold text-ink">
          {naira(p.feeNaira)} for {p.periodMonths} months
        </p>
        <p className="mt-0.5">Build it, send it for review, and pay only once we approve it. Your own domain is included.</p>
      </div>
    );
  }
  if (site.live && !renewSoon && !p.pending) {
    return (
      <div className="rounded-2xl border border-line bg-card p-4 text-sm">
        <p className="font-semibold">Live until {new Date(`${site.paidUntil}T00:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}</p>
        <p className="mt-0.5 text-muted">We&apos;ll remind you before it ends.</p>
      </div>
    );
  }

  async function paid() {
    setBusy(true);
    setError("");
    try {
      onChange((await paySite({ payer_name: payer.trim() || undefined })).data);
      setOpen(false);
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "That didn't work.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-brand-200 bg-primary-soft/40 p-4 text-sm">
      <p className="font-bold">{site.live ? "Renew your webpage" : "Approved! Pay to go live"}</p>
      {p.pending ? (
        <p className="mt-1 text-ink-3">Thanks, we&apos;re checking your payment of {naira(p.pending.amountNaira)}. We&apos;ll email you once it&apos;s confirmed.</p>
      ) : (
        <>
          <p className="mt-1 text-ink-3">
            Transfer {naira(p.feeNaira)} for {p.periodMonths} months, then tell us.
          </p>
          {p.lastDeclined ? <p className="mt-2 text-danger-600">Last payment not confirmed: {p.lastDeclined.reason}</p> : null}
          {p.bank ? (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl bg-card p-3">
              <dt className="text-muted">Bank</dt>
              <dd className="font-semibold">{p.bank.name}</dd>
              <dt className="text-muted">Account</dt>
              <dd className="font-semibold">{p.bank.accountNumber}</dd>
              <dt className="text-muted">Name</dt>
              <dd className="font-semibold">{p.bank.accountName}</dd>
              <dt className="text-muted">Reference</dt>
              <dd className="font-semibold">{p.reference}</dd>
            </dl>
          ) : null}
          {open ? (
            <div className="mt-3 space-y-2">
              <input value={payer} onChange={(e) => setPayer(e.target.value)} placeholder="Name on the account you paid from" className={field} />
              {error ? <p className="text-danger-600">{error}</p> : null}
              <button type="button" disabled={busy} onClick={() => void paid()} className={cn(dark, "w-full")}>
                {busy ? "Sending…" : "I've paid"}
              </button>
            </div>
          ) : (
            <button type="button" disabled={!p.canPay} onClick={() => setOpen(true)} className={cn(dark, "mt-3 w-full")}>
              I&apos;ve paid
            </button>
          )}
        </>
      )}
    </div>
  );
}
