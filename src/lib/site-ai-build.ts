"use client";

import { call, json, listFor, newContentFor, photoSlotsFor, sectionTypesFor, variantsFor, type MySite } from "./site-builder";
import { setCurrentSite } from "./site-current";

/**
 * What the builder can do with each design, sent with the request so the AI only picks things that exist.
 * It is read from the same lists the editor uses, so new sections and looks are known without changing anything here.
 */
function designCatalogue(keys: string[]) {
  return Object.fromEntries(
    keys.map((key) => {
      const types = sectionTypesFor(key).map((t) => t.type);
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

export type AiBuildResult = { data: MySite; design: string; notes: string[]; remaining: number };

/** Creates a new draft website from the owner's description, and makes it the one being worked on. */
export async function aiBuildSite(description: string, title: string, designKeys: string[]): Promise<AiBuildResult> {
  const result = await call<AiBuildResult>("/api/me/site/ai-build", json("POST", { description, title: title || null, designs: designCatalogue(designKeys) }));
  setCurrentSite(result.data.id);
  return result;
}

/** Writes every word of the website just built, or fills its picture boxes with stock photos. */
export const aiFinishSite = (step: "words" | "pictures", description: string, design: string) =>
  call<{ data: MySite; count: number }>("/api/me/site/ai-finish", json("POST", { step, description, design: step === "words" ? layoutOf(design) : null }));
