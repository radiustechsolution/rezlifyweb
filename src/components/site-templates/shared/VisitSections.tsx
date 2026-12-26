import { items, safeUrl, text } from "../anchor/helpers";
import type { PublishedSite } from "@/lib/server/sites";
import { BookingForm } from "../studio/BookingForm";
import { Heading, Photo } from "./blocks";
import { SiteButton } from "./btn";
import { CopyNumber } from "./CopyNumber";
import { MapBox } from "./MapBox";

/** New looks for giving, the map and the booking form, in the design's own colours and lettering. */

type Content = Record<string, unknown>;
type Way = { title?: string; text?: string; bank?: string; number?: string; holder?: string };

const muted = { color: "var(--an-mu)" } as const;
const act = { color: "var(--an-act)" } as const;
const primary = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;

const intl = (n: string) => {
  const d = n.replace(/\D/g, "");
  return d.startsWith("0") ? `234${d.slice(1)}` : d;
};

export function Give({ c, variant, site, contact }: { c: Content; variant: string; site: PublishedSite; contact: string }) {
  const ways = items<Way>(c).filter((w) => w.title || w.number);
  const title = text(c, "title", "Support what we do");
  const words = text(c, "text");
  const button = (style: React.CSSProperties, className = "") => (
    <SiteButton site={site} c={c} labelKey="primaryLabel" fallbackLabel="Give now" fallbackHref={safeUrl(c.giveLink) ?? contact} className={`anx-btn min-h-[52px] shrink-0 px-8 text-[16px] font-bold ${className}`} filled={style} />
  );

  if (variant === "accounts") {
    return (
      <>
        <Heading title={title} intro={words} />
        <div className="grid gap-3 md:gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))" }}>
          {ways.map((w, i) => (
            <div key={i} className="anx-card flex flex-col gap-4 p-6">
              <span className="text-[13px] font-bold uppercase tracking-[0.08em]" style={act}>{w.title}</span>
              {w.number ? (
                <>
                  <span className="an-big text-[30px] leading-none tracking-[0.02em] tabular-nums md:text-[34px]">{w.number}</span>
                  <span className="flex items-end justify-between gap-3">
                    <span className="flex min-w-0 flex-col text-[14px] leading-[1.5]">
                      <strong>{w.holder}</strong>
                      <span style={muted}>{w.bank}</span>
                    </span>
                    <CopyNumber value={w.number} />
                  </span>
                </>
              ) : (
                <p className="m-0 whitespace-pre-line text-[15px] leading-[1.6]" style={muted}>{w.text}</p>
              )}
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-center">{button(primary)}</div>
      </>
    );
  }

  const list = (
    <div>
      {ways.map((w, i) => (
        <div key={i} className="anx-row flex flex-col gap-1 py-4">
          <strong className="text-[17px]">{w.title}</strong>
          <span className="whitespace-pre-line text-[14px] leading-[1.55]" style={muted}>{w.number ? [w.number, w.bank, w.holder].filter(Boolean).join(" · ") : w.text}</span>
        </div>
      ))}
    </div>
  );

  if (variant === "photo") {
    return (
      <div className={text(c, "photo").trim() ? "grid items-center gap-7 md:grid-cols-2 md:gap-14" : "mx-auto flex max-w-[640px] flex-col"}>
        {text(c, "photo").trim() && <Photo src={c.photo} label="giving" className="anx-round aspect-[4/3] w-full md:aspect-[5/6]" />}
        <div className="flex flex-col gap-5">
          <h2 className="an-big m-0 text-[clamp(32px,4.6vw,52px)] leading-[1.06]">{title}</h2>
          {words && <p className="m-0 text-[17px] leading-[1.65]" style={muted}>{words}</p>}
          {list}
          {button(primary, "self-start")}
        </div>
      </div>
    );
  }

  // "band"
  return (
    <div className="anx-round flex flex-col items-center gap-8 px-5 py-12 text-center md:px-12 md:py-20" style={primary}>
      <div className="flex max-w-[720px] flex-col gap-4">
        <h2 className="an-big m-0 text-[clamp(34px,5.6vw,64px)] leading-[1.04]">{title}</h2>
        {words && <p className="m-0 text-[17px] leading-[1.6] opacity-85">{words}</p>}
      </div>
      {button({ background: "var(--an-btnt)", color: "var(--an-btn)" })}
      {ways.length > 0 && (
        <div className="anx-cols flex w-full flex-col gap-6 md:flex-row md:justify-center md:gap-0">
          {ways.map((w, i) => (
            <span key={i} className="flex flex-1 flex-col gap-1.5 px-6">
              <strong className="text-[16px]">{w.title}</strong>
              <span className="whitespace-pre-line text-[14px] leading-[1.55] opacity-85">{w.number ? `${w.number}\n${[w.bank, w.holder].filter(Boolean).join(" · ")}` : w.text}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const PIN = "M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z";
const CLOCK = "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2";
const PHONE = "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z";

const directions = (address: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

export function FindUs({ c, variant, site }: { c: Content; variant: string; site: PublishedSite }) {
  const address = site.contact.address ?? "";
  const { phone, whatsapp, hours } = site.contact;
  const title = text(c, "title", "Find us");
  const landmark = text(c, "landmark");
  const intro = text(c, "intro");
  const lead = intro ? <p className="m-0 text-[16px] leading-[1.6]" style={muted}>{intro}</p> : null;
  const go = (
    <a href={directions(address)} target="_blank" rel="noopener noreferrer" className="anx-btn inline-flex min-h-12 items-center px-6 text-[15px] font-bold no-underline" style={primary}>
      Get directions
    </a>
  );
  const line = (d: string, head: string, value: React.ReactNode) => (
    <div className="anx-row flex gap-4 py-4">
      <span className="mt-0.5 flex-none" style={act}><Icon d={d} /></span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[12px] font-bold uppercase tracking-[0.08em]" style={muted}>{head}</span>
        <span className="whitespace-pre-line text-[16px] leading-[1.5]">{value}</span>
      </span>
    </div>
  );
  const details = (
    <div>
      {line(PIN, "Address", landmark ? `${address}\n${landmark}` : address)}
      {hours && line(CLOCK, "Open", hours)}
      {phone && line(PHONE, "Phone", <a href={`tel:${phone.replace(/\s/g, "")}`} style={{ color: "inherit" }}>{phone}</a>)}
    </div>
  );

  if (variant === "card") {
    return (
      <div className="anx-round relative overflow-hidden">
        <MapBox address={address} className="anx-map" height="clamp(300px, 52vw, 600px)" />
        <div className="anx-card relative m-3 flex flex-col gap-3 p-5 md:absolute md:left-7 md:top-7 md:m-0 md:w-[380px] md:p-7 md:shadow-[0_18px_50px_rgba(0,0,0,0.16)]" style={{ background: "var(--an-bg)" }}>
          <h2 className="an-big m-0 text-[28px] leading-tight">{title}</h2>
          {lead}
          {details}
          {go}
        </div>
      </div>
    );
  }

  if (variant === "split") {
    return (
      <div className="grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
        <div className="flex flex-col justify-center gap-5">
          <h2 className="an-big m-0 text-[clamp(30px,4.2vw,48px)] leading-[1.08]">{title}</h2>
          {lead}
          {details}
          <span>{go}</span>
        </div>
        <MapBox address={address} className="anx-map anx-round" height="clamp(280px, 46vw, 520px)" />
      </div>
    );
  }

  // "big"
  return (
    <div className="flex flex-col items-center gap-7 text-center">
      <span className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.1em]" style={act}>
        <Icon d={PIN} />
        {title}
      </span>
      <h2 className="an-big m-0 max-w-[900px] text-[clamp(30px,5.4vw,64px)] leading-[1.08]">{address}</h2>
      {landmark && <p className="m-0 text-[17px]" style={muted}>{landmark}</p>}
      {intro && <p className="m-0 max-w-[560px] text-[16px] leading-[1.6]" style={muted}>{intro}</p>}
      <span className="flex flex-wrap justify-center gap-3">
        {go}
        {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="anx-chip anx-btn inline-flex min-h-12 items-center px-6 text-[15px] font-bold no-underline">Call us</a>}
        {whatsapp && <a href={`https://wa.me/${intl(whatsapp)}`} target="_blank" rel="noopener noreferrer" className="anx-chip anx-btn inline-flex min-h-12 items-center px-6 text-[15px] font-bold no-underline">WhatsApp</a>}
      </span>
      <MapBox address={address} className="anx-map anx-round w-full" height="clamp(220px, 28vw, 320px)" />
    </div>
  );
}

export function Booking({ c, variant, site }: { c: Content; variant: string; site: PublishedSite }) {
  const services = text(c, "services").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 30);
  const title = text(c, "title", "Book or ask us anything");
  const intro = text(c, "intro", "Fill this in and we will call you soon.");
  const { phone, whatsapp } = site.contact;
  const form = (chips?: boolean) => (
    <BookingForm site={site.name} enabled={!site.basePath} services={services} chips={chips} buttonLabel={text(c, "buttonLabel", "Send")} thanks={text(c, "thanks", "Thank you! We will call you soon.")} />
  );
  const head = (className = "") => (
    <div className={`flex flex-col gap-3 ${className}`}>
      <h2 className="an-big m-0 text-[clamp(30px,5vw,50px)] leading-[1.04]">{title}</h2>
      <p className="m-0 text-[16px] leading-[1.6] md:text-[18px]" style={muted}>{intro}</p>
    </div>
  );

  if (variant === "centred" || (variant === "photo" && !text(c, "photo").trim())) {
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-7">
        {head("items-center text-center")}
        <div className="anx-card p-5 md:p-8">{form()}</div>
      </div>
    );
  }

  if (variant === "photo") {
    return (
      <div className="anx-card grid overflow-hidden md:grid-cols-2">
        <div className="relative flex min-h-[300px] flex-col justify-end text-white">
          <Photo src={c.photo} label="booking" quiet className="absolute inset-0 size-full" />
          <div className="anx-shade relative flex flex-col gap-3 p-6 pt-24 md:p-9 md:pt-40">
            <h2 className="an-big m-0 text-[clamp(30px,4vw,44px)] leading-[1.06]">{title}</h2>
            <p className="m-0 text-[16px] leading-[1.6] opacity-90">{intro}</p>
          </div>
        </div>
        <div className="p-5 md:p-9">{form()}</div>
      </div>
    );
  }

  // "choose": pick what you need first, with the phone beside it
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] md:gap-10">
      <div className="flex flex-col gap-6">
        {head()}
        {form(true)}
      </div>
      {(phone || whatsapp) && (
        <aside className="anx-round flex flex-col gap-4 self-start p-6 md:p-8" style={primary}>
          <span className="an-big text-[24px] leading-tight">Would you rather talk?</span>
          <span className="text-[15px] leading-[1.6] opacity-85">Call us or send a message and we will sort it out with you.</span>
          {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="anx-btn flex min-h-12 items-center justify-center text-[15px] font-bold no-underline" style={{ background: "var(--an-btnt)", color: "var(--an-btn)" }}>Call {phone}</a>}
          {whatsapp && <a href={`https://wa.me/${intl(whatsapp)}`} target="_blank" rel="noopener noreferrer" className="anx-btn flex min-h-12 items-center justify-center border-[1.5px] border-current text-[15px] font-bold no-underline" style={{ color: "inherit" }}>WhatsApp us</a>}
        </aside>
      )}
    </div>
  );
}
