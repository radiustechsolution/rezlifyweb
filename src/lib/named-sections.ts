/**
 * Sections people look for by their own name. Each is an ordinary section added with its look and words already set,
 * so nothing new has to be saved on the server. Not a "use client" file.
 */

type Named = { key: string; label: string; type: string };

export const NAMED_SECTIONS: Named[] = [
  { key: "believe", label: "What we believe", type: "faq" },
  { key: "prayer", label: "Prayer request", type: "booking" },
  { key: "visit", label: "Plan your visit", type: "contact" },
];

const CHURCH = ["hearth", "cornerstone", "lumen", "beacon", "shelf"];
const RETIRED = ["studio", "volt", "aura", "lens"];
const PRAY = "How can we pray for you?";

type Preset = { type: string; variant: string; content: Record<string, unknown> };

/** What to add for a choice written "named:key"; undefined for an ordinary kind of section. */
export function namedPreset(choice: string, template: string): Preset | undefined {
  const church = CHURCH.includes(template);
  switch (choice) {
    case "named:believe":
      return {
        type: "faq",
        variant: "beliefs",
        content: {
          title: "What we believe",
          items: church
            ? [{ q: "The Bible", a: "Say what your church believes about the Bible." }, { q: "God", a: "Say what your church believes about God." }, { q: "Jesus", a: "Say what your church believes about Jesus." }]
            : [{ q: "Our first promise", a: "Say what you stand for and how you keep it." }, { q: "Our second promise", a: "Add one more." }, { q: "Our third promise", a: "And one more." }],
        },
      };
    case "named:prayer":
      return {
        type: "booking",
        // "prayer" is what the church starter pages save: their designs draw it themselves, the others have a look for it.
        variant: "prayer",
        content: { title: PRAY, intro: "Share your request and our team will pray with you.", buttonLabel: "Send request", thanks: "Thank you. We are praying for you.", note: "No account needed." },
      };
    case "named:visit":
      return { type: "contact", variant: church ? "default" : "map", content: { title: "Plan your visit", buttonLabel: "Get directions", note: "" } };
    default:
      return undefined;
  }
}

/** The "add a section" list: every kind, with each named one right after the kind it is made from. */
export function addChoices(types: { type: string; label: string }[], template: string): { type: string; label: string }[] {
  if (RETIRED.includes(template)) return types;
  return types.flatMap((t) => [t, ...NAMED_SECTIONS.filter((n) => n.type === t.type).map((n) => ({ type: `named:${n.key}`, label: n.label }))]);
}

type Added = { type: string; variant: string; content: Record<string, unknown> };

export function isPrayer(template: string, s: Added): boolean {
  if (s.type !== "booking") return false;
  return s.variant === "prayer" || (CHURCH.includes(template) && !["centred", "photo", "choose"].includes(s.variant));
}

/** The name to show for a section already on a page. */
export function sectionName(s: Added, usual: string): string {
  const title = typeof s.content.title === "string" ? s.content.title.trim() : "";
  if (s.type === "booking" && (s.variant === "prayer" || title === PRAY)) return "Prayer request";
  if (s.type === "faq" && title === "What we believe") return "What we believe";
  if (s.type === "contact" && title === "Plan your visit") return "Plan your visit";
  return usual;
}
