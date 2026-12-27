"use client";

import { useEffect, useState } from "react";
import { uploadSitePhoto, type MySite } from "@/lib/site-builder";
import { addProductPhotos } from "@/lib/site-products";
import { inMemory, shrinkImage } from "@/lib/shrink-image";
import { aiBuildSite, aiFinishSite, type AiFacts } from "@/lib/site-ai-build";

const EXAMPLES = [
  "I run a bakery in Akure. Warm and elegant. I want to show my cakes, take orders and let people find me.",
  "A church in Ibadan. Calm and modern, with service times, messages, events and a prayer request form.",
  "I am a photographer in Lagos. Simple and dark, with my work, packages and a booking form.",
];

const MAX_ITEMS = 12;
const MAX_PHOTOS = 8;

type Item = { name: string; price: string; photo: File | null };
const blank = (): Item => ({ name: "", price: "", photo: null });

const field = "h-12 w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] text-ink placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const main = "inline-flex h-12 items-center justify-center rounded-[12px] bg-ink px-6 text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-50";
const quiet = "inline-flex h-12 items-center justify-center rounded-[12px] border border-line-strong px-5 text-[15px] font-semibold text-ink hover:border-ink/40 disabled:opacity-50";

/** A small picture of a photo picked from the phone. */
function Thumb({ file, className }: { file: File; className: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const made = URL.createObjectURL(file);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [file]);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt="" className={className} /> : <span className={className} />;
}

/** The photo's own copy, so it can still be sent after the phone moves or syncs the original. */
async function held(file: File): Promise<File> {
  try {
    return await inMemory(file);
  } catch {
    return file;
  }
}

/** "Describe it, we build it": a whole draft website from a few sentences and a few answers. Nothing is published. */
export function BuildWithAi({ designKeys, defaultTitle, onStarted }: { designKeys: string[]; defaultTitle: string; onStarted: (site: MySite, note?: string) => void }) {
  const [step, setStep] = useState<"describe" | "details">("describe");
  const [description, setDescription] = useState("");
  const [title, setTitle] = useState(defaultTitle);
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [hours, setHours] = useState("");
  const [items, setItems] = useState<Item[]>([blank(), blank(), blank()]);
  const [photos, setPhotos] = useState<File[]>([]);
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");
  const busy = phase !== "";
  const ready = description.trim().length >= 20;

  const change = (at: number, patch: Partial<Item>) => setItems((list) => list.map((item, i) => (i === at ? { ...item, ...patch } : item)));

  async function addPhotos(picked: FileList | null) {
    const files = await Promise.all(Array.from(picked ?? []).filter((f) => f.type.startsWith("image/")).map(held));
    setPhotos((list) => [...list, ...files].slice(0, MAX_PHOTOS));
  }

  /** Sends their photos to the website just made. One that will not send is left out, not fatal. */
  async function send(products: { row: number; id: number }[]) {
    let failed = 0;
    const general: string[] = [];
    const itemPhotos: { name: string; url: string }[] = [];
    for (const file of photos) {
      try {
        general.push(await uploadSitePhoto(await shrinkImage(file)));
      } catch {
        failed++;
      }
    }
    for (const [row, item] of items.entries()) {
      if (!item.photo || !item.name.trim()) continue;
      try {
        const small = await shrinkImage(item.photo);
        const product = products.find((p) => p.row === row);
        if (product) await addProductPhotos(product.id, [small]);
        itemPhotos.push({ name: item.name.trim(), url: await uploadSitePhoto(small) });
      } catch {
        failed++;
      }
    }
    return { general, itemPhotos, failed };
  }

  async function build() {
    setError("");
    setPhase("Choosing a design and arranging your pages…");
    const about = description.trim();
    const facts: AiFacts = {
      whatsapp: whatsapp.trim() || null,
      address: address.trim() || null,
      hours: hours.trim() || null,
      items: items.map((i) => ({ name: i.name.trim(), price: Number(i.price) || null })),
      photos: photos.length,
    };
    try {
      const built = await aiBuildSite(about, title.trim(), designKeys, facts);
      let site = built.data;
      const notes = [`Built with the ${built.design} design.`, ...built.notes];
      // The website exists now; if a step fails, the owner keeps what there is.
      let mine: Awaited<ReturnType<typeof send>> = { general: [], itemPhotos: [], failed: 0 };
      if (photos.length > 0 || items.some((i) => i.photo && i.name.trim())) {
        setPhase("Adding your photos…");
        mine = await send(built.products ?? []);
        if (mine.failed > 0) notes.push(`${mine.failed === 1 ? "One photo" : `${mine.failed} photos`} could not be sent. Add ${mine.failed === 1 ? "it" : "them"} in the builder.`);
      }
      let problem = "";
      try {
        setPhase("Writing every page…");
        site = (await aiFinishSite("words", about, site.templateKey)).data;
      } catch (e) {
        problem = e instanceof Error ? e.message : "We couldn't finish the words.";
      }
      // Their own photos go up even when the writing did not finish.
      if (!problem || mine.general.length > 0 || mine.itemPhotos.length > 0) {
        try {
          setPhase("Choosing your pictures…");
          const pictured = await aiFinishSite("pictures", about, site.templateKey, { photos: mine.general, item_photos: mine.itemPhotos });
          site = pictured.data;
          if (pictured.count > 0) notes.push("Some pictures are free stock photos: put your own in where you can.");
        } catch (e) {
          problem ||= e instanceof Error ? e.message : "We couldn't finish the pictures.";
        }
      }
      if (problem) notes.push(problem);
      notes.push("Check everything, then publish when you are happy.");
      onStarted(site, notes.join(" "));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPhase("");
    }
  }

  return (
    <div className="mt-5 rounded-[18px] border border-line bg-card p-4 sm:p-5">
      {step === "describe" ? (
        <>
          <p className="text-lg font-bold">Describe it, we build it</p>
          <p className="mt-0.5 text-[13px] text-muted">Say what you do, the feel you want and what visitors should be able to do. AI picks the design, colours, menu and pages. You check it all before it goes live.</p>
          <textarea
            className="mt-3 min-h-[104px] w-full rounded-[12px] border border-line-strong bg-card px-3.5 py-2.5 text-[15px] text-ink placeholder:text-subtle focus:border-ink/40 focus:outline-none"
            value={description}
            maxLength={800}
            aria-label="Describe the website you want"
            placeholder={EXAMPLES[0]}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {["Bakery", "Church", "Photographer"].map((label, i) => (
              <button key={label} type="button" onClick={() => setDescription(EXAMPLES[i])} className="h-8 rounded-full border border-line px-3 text-[13px] font-semibold text-muted hover:border-ink/40 hover:text-ink">
                {label} example
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input className={`${field} sm:flex-1`} value={title} maxLength={80} aria-label="Name of your business" placeholder="Name of your business" onChange={(e) => setTitle(e.target.value)} />
            <button type="button" disabled={!ready} onClick={() => setStep("details")} className={main}>Next</button>
          </div>
          <p className="mt-4 border-t border-line pt-3 text-[13px] text-muted">Or pick a design yourself below.</p>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void build();
          }}
        >
          <p className="text-lg font-bold">A few details</p>
          <p className="mt-0.5 text-[13px] text-muted">All optional. What you type goes on your website as it is. What you skip is left off, and nothing is made up.</p>
          <fieldset disabled={busy} className="m-0 min-w-0 border-0 p-0">
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                WhatsApp number
                <input className={field} type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={whatsapp} placeholder="0803 123 4567" onChange={(e) => setWhatsapp(e.target.value.replace(/[^\d+()\s-]/g, ""))} />
              </label>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                Location
                <input className={field} maxLength={200} value={address} placeholder="12 Oba Adesida Road, Akure" onChange={(e) => setAddress(e.target.value)} />
              </label>
            </div>
            <label className="mt-3 flex flex-col gap-1.5 text-[13px] font-semibold">
              Opening hours or service times
              <textarea className={`${field} h-auto min-h-[72px] py-2.5 font-normal`} rows={2} maxLength={200} value={hours} placeholder={"Monday to Saturday, 8am to 6pm\nSunday, 1pm to 5pm"} onChange={(e) => setHours(e.target.value)} />
            </label>

            <p className="mt-4 text-[13px] font-semibold">What do you sell or offer?</p>
            <ul className="m-0 mt-1.5 flex list-none flex-col gap-2 p-0">
              {items.map((item, i) => (
                <li key={i} className="flex gap-2">
                  <input className={`${field} min-w-0 flex-1`} maxLength={80} value={item.name} aria-label={`Item ${i + 1}`} placeholder={i === 0 ? "Birthday cake" : "Item or service"} onChange={(e) => change(i, { name: e.target.value })} />
                  <input className={`${field} !w-[104px] flex-none sm:!w-[140px]`} inputMode="numeric" value={item.price} aria-label={`Price of item ${i + 1} in naira`} placeholder="₦ price" onChange={(e) => change(i, { price: e.target.value.replace(/\D/g, "").slice(0, 9) })} />
                  <label className="relative flex size-12 flex-none cursor-pointer items-center justify-center overflow-hidden rounded-[12px] border border-line-strong text-[11px] font-semibold text-muted hover:border-ink/40">
                    {item.photo ? <Thumb file={item.photo} className="size-full object-cover" /> : "Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="absolute inset-0 cursor-pointer opacity-0"
                      aria-label={`Photo of item ${i + 1}`}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void held(file).then((photo) => change(i, { photo }));
                        e.target.value = "";
                      }}
                    />
                  </label>
                </li>
              ))}
            </ul>
            {items.length < MAX_ITEMS && (
              <button type="button" onClick={() => setItems((list) => [...list, blank()])} className="mt-2 min-h-9 cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold underline underline-offset-4">
                Add another
              </button>
            )}

            <p className="mt-4 text-[13px] font-semibold">Photos of your business or work</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {photos.map((file, i) => (
                <span key={`${file.name}-${i}`} className="relative">
                  <Thumb file={file} className="block size-[72px] rounded-[12px] object-cover" />
                  <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos((list) => list.filter((_, n) => n !== i))} className="absolute -right-1.5 -top-1.5 flex size-6 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-card text-[15px] leading-none">
                    ×
                  </button>
                </span>
              ))}
              {photos.length < MAX_PHOTOS && (
                <label className="relative flex size-[72px] cursor-pointer items-center justify-center rounded-[12px] border border-dashed border-line-strong text-2xl text-muted hover:border-ink/40">
                  +
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="absolute inset-0 cursor-pointer opacity-0"
                    aria-label="Add photos"
                    onChange={(e) => {
                      void addPhotos(e.target.files).then(() => {
                        e.target.value = "";
                      });
                    }}
                  />
                </label>
              )}
            </div>
          </fieldset>
          <div className="mt-5 flex gap-2">
            <button type="button" disabled={busy} onClick={() => setStep("describe")} className={quiet}>Back</button>
            <button type="submit" disabled={busy} className={`${main} flex-1 sm:flex-none`}>{busy ? "Building…" : "Build my website"}</button>
          </div>
          {busy && (
            <div role="status" className="mt-3 flex items-center gap-3 text-sm font-semibold">
              <span className="size-4 animate-spin rounded-full border-2 border-line-strong border-t-brand-500" aria-hidden="true" />
              {phase}
            </div>
          )}
          {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        </form>
      )}
    </div>
  );
}
