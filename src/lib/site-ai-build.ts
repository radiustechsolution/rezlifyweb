"use client";

import { call, json, newContentFor, sectionTypesFor, variantsFor, type MySite } from "./site-builder";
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
          new: Object.fromEntries(types.map((type) => [type, newContentFor(type, key) ?? {}])),
        },
      ];
    }),
  );
}

export type AiBuildResult = { data: MySite; design: string; notes: string[]; remaining: number };

/** Creates a new draft website from the owner's description, and makes it the one being worked on. */
export async function aiBuildSite(description: string, title: string, designKeys: string[]): Promise<AiBuildResult> {
  const result = await call<AiBuildResult>("/api/me/site/ai-build", json("POST", { description, title: title || null, designs: designCatalogue(designKeys) }));
  setCurrentSite(result.data.id);
  return result;
}
