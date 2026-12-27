"use client";

import { call, json, listFor, newContentFor, photoSlotsFor, sectionTypesFor, variantsFor, type MySite } from "./site-builder";
import { setCurrentSite } from "./site-current";

/** Parts that show the owner's own records, which only they can pick. */
const OWN_RECORDS = ["rsvp", "form"];

/**
 * What the builder can do with each design, sent with the request so the AI only picks things that exist.
 * It is read from the same lists the editor uses, so new sections and looks are known without changing anything here.
 */
function designCatalogue(keys: string[]) {
  return Object.fromEntries(
    keys.map((key) => {
      // Every section a person can add by hand on this design, not only the ones it draws in its own way.
      const types = sectionTypesFor(key).map((t) => t.type).filter((type) => !OWN_RECORDS.includes(type));
      return [
        key,
        {
          types,
          variants: Object.fromEntries(types.map((type) => [type, variantsFor(type, key).map((v) => v.key)])),
          labels: Object.fromEntries(types.map((type) => [type, Object.fromEntries(variantsFor(type, key).map((v) => [v.key, v.label]))])),
          new: Object.fromEntries(types.map((type) => [type, newContentFor(type, key) ?? {}])),
        },
      ];
    }),
  );
}

/** Where each look of one design keeps its pictures and rows. */
function layoutOf(design: string) {
  const types = sectionTypesFor(design).map((t) => t.type);
  const slots = Object.fromEntries(types.map((type) => [type, Object.fromEntries(variantsFor(type, design).map((v) => [v.key, photoSlotsFor(type, v.key).map(({ key, many }) => ({ key, many }))]))]));
  const rows = Object.fromEntries(
    types.map((type) => [
      type,
      Object.fromEntries(
        variantsFor(type, design).flatMap((v) => {
          const list = listFor(type, design, v.key);
          return list ? [[v.key, { keys: list.fields.map((f) => f.key), photo: list.fields.some((f) => f.photo) }]] : [];
        }),
      ),
    ]),
  );
  return { slots, rows };
}

/** The owner's answers before building. What is empty is left off the website. */
export type AiFacts = { whatsapp: string | null; address: string | null; hours: string | null; items: { name: string; price: number | null }[]; photos: number };

/** "products" are the shop items made from their answers, by their row in the form, so each can get its photo. */
export type AiBuildResult = { data: MySite; design: string; notes: string[]; remaining: number; products?: { row: number; id: number }[] };

/** Creates a new draft website from the owner's description, and makes it the one being worked on. */
export async function aiBuildSite(description: string, title: string, designKeys: string[], facts: AiFacts): Promise<AiBuildResult> {
  const result = await call<AiBuildResult>("/api/me/site/ai-build", json("POST", { description, title: title || null, designs: designCatalogue(designKeys), facts }));
  setCurrentSite(result.data.id);
  return result;
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * Writes every word of the website just built, or fills its picture boxes with free photos.
 * A big website takes more than one request, so this asks again until the server says it is done.
 */
export async function aiFinishSite(step: "words" | "pictures", description: string, design: string, own?: { photos: string[]; item_photos: { name: string; url: string }[] }): Promise<{ data: MySite; count: number }> {
  const body = { step, description, design: step === "words" ? layoutOf(design) : null, ...own };
  let done = 0;
  for (let turn = 1; ; turn++) {
    const result = await call<{ data: MySite; count: number; more: boolean }>("/api/me/site/ai-finish", json("POST", body));
    // Words are counted from the start; pictures are counted request by request.
    const total = step === "words" ? result.count : done + result.count;
    if (!result.more || turn >= 10) return { data: result.data, count: total };
    // Nothing moved: the AI is busy, so wait a little before asking again.
    if (total === done) await pause(5000);
    done = total;
  }
}
