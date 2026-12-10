import type { PublishedSite } from "@/lib/server/sites";
import { chatHref, text } from "../anchor/helpers";
import { ContactForm } from "./ContactForm";
import { MapBox } from "./MapBox";

/** The contact styles every design shares. A design's own layout is the default; these are the other choices. */
export const CONTACT_STYLES = ["cards", "form", "map"];
export const isContactStyle = (variant: string) => CONTACT_STYLES.includes(variant);

const edge = { borderColor: "var(--an-line)" } as const;
const muted = { color: "var(--an-mu)" } as const;
const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const card = { background: "var(--an-card)", borderColor: "var(--an-line)" } as const;

function ways(site: PublishedSite) {
  const { phone, whatsapp, email, address, hours } = site.contact;
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  return {
    phone,
    email,
    address,
    hours,
    tel: phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : null,
    wa: digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null,
    directions: address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null,
  };
}

const Heading = ({ c, fallback }: { c: Record<string, unknown>; fallback: string }) => <h2 className="an-big an-rv m-0 text-[clamp(30px,5vw,54px)] leading-[1.04]">{text(c, "title", fallback)}</h2>;

export function ContactStyles({ c, site, variant }: { c: Record<string, unknown>; site: PublishedSite; variant: string }) {
  const w = ways(site);

  if (variant === "form") {
    const rows = [["Phone", w.phone], ["Email", w.email], ["Address", w.address], ["Opening times", w.hours]].filter(([, v]) => v);
    return (
      <div className="flex flex-col gap-6 md:gap-10">
        <Heading c={c} fallback="Send us a message" />
        <div className="grid items-start gap-6 md:grid-cols-[1.1fr_1fr] md:gap-10">
          <ContactForm site={site.name} enabled={!site.basePath} note={text(c, "note")} />
          <div className="flex flex-col gap-5">
            <p className="m-0 text-lg font-bold">Or reach us directly</p>
            <div>
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 border-b py-3 text-[15px]" style={edge}>
                  <span style={muted}>{label}</span>
                  <strong className="text-right">{value}</strong>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2.5">
              <a href={chatHref(site)} className="an-btn flex min-h-14 items-center justify-center rounded-full text-base font-bold no-underline" style={accentBg}>Chat on Rezlify →</a>
              {w.wa && <a href={w.wa} className="flex min-h-12 items-center justify-center rounded-full border-[1.5px] font-semibold no-underline" style={edge}>WhatsApp</a>}
            </div>
          </div>
        </div>
        {w.address && <MapBox address={w.address} className="rounded-[22px] md:rounded-[30px]" height="clamp(220px, 34vw, 380px)" />}
      </div>
    );
  }

  if (variant === "map") {
    return (
      <div className="relative">
        <MapBox address={w.address} className="rounded-[22px] md:rounded-[32px]" height="clamp(360px, 52vw, 580px)" />
        <div className="mt-3 flex flex-col gap-4 rounded-[20px] border p-5 md:absolute md:left-8 md:top-8 md:mt-0 md:w-[360px] md:rounded-[24px] md:p-6" style={card}>
          <h2 className="an-big m-0 text-[clamp(26px,3.4vw,38px)] leading-[1.05]">{text(c, "title", "Visit us")}</h2>
          <div className="flex flex-col gap-1.5 text-[15px]">
            {w.address && <span>{w.address}</span>}
            {w.hours && <span style={muted}>{w.hours}</span>}
            {w.phone && <a href={w.tel ?? undefined} className="font-semibold no-underline" style={{ color: "inherit" }}>{w.phone}</a>}
          </div>
          <div className="flex flex-wrap gap-2">
            {w.directions && <a href={w.directions} target="_blank" rel="noopener noreferrer" className="an-btn flex min-h-12 items-center rounded-full px-5 font-bold no-underline" style={accentBg}>Get directions ↗</a>}
            <a href={chatHref(site)} className="flex min-h-12 items-center rounded-full border-[1.5px] px-5 font-semibold no-underline" style={edge}>Chat on Rezlify</a>
          </div>
          {text(c, "note") && <span className="text-[13px]" style={muted}>{text(c, "note")}</span>}
        </div>
      </div>
    );
  }

  // cards: one tap card for each way to reach the business, with the map underneath
  const tiles: { label: string; value: string; href: string; external?: boolean }[] = [
    { label: "Chat", value: "Chat on Rezlify", href: chatHref(site) },
    ...(w.phone && w.tel ? [{ label: "Call", value: w.phone, href: w.tel }] : []),
    ...(w.wa ? [{ label: "WhatsApp", value: "Message us", href: w.wa, external: true }] : []),
    ...(w.email ? [{ label: "Email", value: w.email, href: `mailto:${w.email}` }] : []),
    ...(w.address && w.directions ? [{ label: "Visit", value: w.address, href: w.directions, external: true }] : []),
  ];

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <Heading c={c} fallback="Talk to us" />
        {w.hours && <p className="m-0 text-base" style={muted}>{w.hours}</p>}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 md:gap-4">
        {tiles.map((t) => (
          <a key={t.label} href={t.href} {...(t.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="an-btn flex min-h-[120px] flex-col justify-between gap-4 rounded-[20px] border p-5 no-underline md:rounded-[26px] md:p-6" style={{ ...card, color: "inherit" }}>
            <span className="text-[13px] font-bold tracking-[.08em]" style={{ color: "var(--an-act)" }}>{t.label.toUpperCase()}</span>
            <span className="break-words text-lg font-bold leading-[1.2]">{t.value} →</span>
          </a>
        ))}
      </div>
      {w.address && <MapBox address={w.address} className="rounded-[22px] md:rounded-[30px]" height="clamp(220px, 34vw, 380px)" />}
      {text(c, "note") && <p className="m-0 text-center text-[13px]" style={muted}>{text(c, "note")}</p>}
    </div>
  );
}
