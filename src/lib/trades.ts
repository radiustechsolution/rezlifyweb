/**
 * Everyone people can hire, grouped the way customers look for help. Two sides:
 * artisans (hands-on work near you) and professionals (skilled work, often online).
 * Same list as the API's app/Support/Trades.php. Change both together, and never rename a slug:
 * businesses and rankings store them.
 */

/** How an artisan or professional works with customers. */
export type ServiceMode = "home" | "walk_in" | "drop_off" | "online";

/** Artisans: hands-on work near you. Professionals: design, tech, business, legal and more. */
export type Side = "artisan" | "professional";

export type Trade = { slug: string; name: string; modes: ServiceMode[] };
export type TradeGroup = {
  slug: string;
  name: string;
  side?: Side;
  trades: Trade[];
};

/** Most services a business can add on top of its main one, from either side. */
export const MAX_EXTRA_TRADES = 4;

export const serviceModes: { id: ServiceMode; label: string; hint: string }[] =
  [
    {
      id: "home",
      label: "I come to customers",
      hint: "At their home, office or event",
    },
    {
      id: "walk_in",
      label: "Customers come to me",
      hint: "At my shop, salon or workshop",
    },
    {
      id: "drop_off",
      label: "Customers drop off and pick up",
      hint: "They leave it with me and collect it when done",
    },
    {
      id: "online",
      label: "I work online",
      hint: "With clients anywhere in Nigeria: chat, calls and files through Rezlify",
    },
  ];

/** Short words for a mode, e.g. on a page: "Comes to you". */
export const modeShort: Record<ServiceMode, string> = {
  home: "Comes to you",
  walk_in: "Visit their place",
  drop_off: "Drop off and pick up",
  online: "Works online",
};

export const travelChoices = [5, 10, 20, 30, 50];

export const tradeGroups: TradeGroup[] = [
  {
    slug: "home-building",
    name: "Home repairs and building",
    trades: [
      { slug: "electrician", name: "Electrician", modes: ["home"] },
      { slug: "plumber", name: "Plumber", modes: ["home"] },
      { slug: "carpenter", name: "Carpenter", modes: ["home", "walk_in"] },
      { slug: "mason", name: "Mason / bricklayer", modes: ["home"] },
      { slug: "painter", name: "Painter", modes: ["home"] },
      { slug: "tiler", name: "Tiler", modes: ["home"] },
      { slug: "pop-installer", name: "POP ceiling installer", modes: ["home"] },
      { slug: "welder", name: "Welder", modes: ["home", "walk_in"] },
      {
        slug: "aluminium-glass",
        name: "Aluminium and glass",
        modes: ["home", "walk_in"],
      },
      {
        slug: "solar-inverter",
        name: "Solar and inverter installer",
        modes: ["home"],
      },
      {
        slug: "ac-fridge",
        name: "AC and fridge technician",
        modes: ["home", "drop_off"],
      },
    ],
  },
  {
    slug: "phones-appliances",
    name: "Phones and appliances",
    trades: [
      {
        slug: "phone-repair",
        name: "Phone repair",
        modes: ["drop_off", "walk_in"],
      },
      {
        slug: "laptop-repair",
        name: "Laptop repair",
        modes: ["drop_off", "walk_in"],
      },
      {
        slug: "appliance-repair",
        name: "TV and appliance repair",
        modes: ["drop_off", "home"],
      },
      {
        slug: "generator-repair",
        name: "Generator repair",
        modes: ["home", "drop_off"],
      },
    ],
  },
  {
    slug: "fashion",
    name: "Fashion",
    trades: [
      {
        slug: "tailor",
        name: "Tailor / fashion designer",
        modes: ["walk_in", "home"],
      },
      {
        slug: "shoemaker",
        name: "Shoemaker / cobbler",
        modes: ["walk_in", "drop_off"],
      },
      {
        slug: "gele-beads",
        name: "Gele and beads",
        modes: ["home", "walk_in"],
      },
    ],
  },
  {
    slug: "beauty",
    name: "Beauty and grooming",
    trades: [
      { slug: "barber", name: "Barber", modes: ["walk_in", "home"] },
      {
        slug: "hairstylist",
        name: "Hairstylist and braider",
        modes: ["walk_in", "home"],
      },
      {
        slug: "makeup-artist",
        name: "Makeup artist",
        modes: ["home", "walk_in"],
      },
      {
        slug: "nail-technician",
        name: "Nail technician",
        modes: ["walk_in", "home"],
      },
      {
        slug: "lash-technician",
        name: "Lash technician",
        modes: ["walk_in", "home"],
      },
    ],
  },
  {
    slug: "home-care",
    name: "Home care",
    trades: [
      { slug: "cleaner", name: "Cleaner", modes: ["home"] },
      {
        slug: "fumigation",
        name: "Fumigation and pest control",
        modes: ["home"],
      },
      {
        slug: "laundry",
        name: "Laundry and dry cleaning",
        modes: ["drop_off", "home"],
      },
      { slug: "gardener", name: "Gardener", modes: ["home"] },
    ],
  },
  {
    slug: "events-food",
    name: "Events and food",
    trades: [
      {
        slug: "event-planner",
        name: "Event planner",
        modes: ["home", "walk_in"],
      },
      { slug: "event-decorator", name: "Event decorator", modes: ["home"] },
      { slug: "caterer", name: "Caterer", modes: ["home"] },
      { slug: "private-chef", name: "Private chef", modes: ["home"] },
      { slug: "baker", name: "Baker", modes: ["walk_in", "home"] },
    ],
  },
  {
    slug: "vehicles",
    name: "Vehicles",
    trades: [
      {
        slug: "auto-mechanic",
        name: "Auto mechanic",
        modes: ["drop_off", "home"],
      },
      {
        slug: "auto-electrician",
        name: "Auto electrician",
        modes: ["drop_off", "home"],
      },
      { slug: "panel-beater", name: "Panel beater", modes: ["drop_off"] },
      { slug: "vulcanizer", name: "Vulcanizer", modes: ["walk_in", "home"] },
      {
        slug: "motorcycle-mechanic",
        name: "Motorcycle mechanic",
        modes: ["drop_off"],
      },
      {
        slug: "car-wash",
        name: "Car wash and detailing",
        modes: ["walk_in", "home"],
      },
    ],
  },

  /* ------------------------------ professionals ------------------------------ */

  {
    slug: "design-creative",
    name: "Design and creative",
    side: "professional",
    trades: [
      { slug: "graphic-designer", name: "Graphic designer", modes: ["online"] },
      { slug: "ui-ux-designer", name: "UI/UX designer", modes: ["online"] },
      { slug: "video-editor", name: "Video editor", modes: ["online"] },
      {
        slug: "animator",
        name: "Animator and motion designer",
        modes: ["online"],
      },
      {
        slug: "photographer",
        name: "Photographer",
        modes: ["home", "walk_in"],
      },
      { slug: "videographer", name: "Videographer", modes: ["home"] },
      { slug: "ai-video-creator", name: "AI video creator", modes: ["online"] },
      {
        slug: "ai-content-creator",
        name: "AI image and content creator",
        modes: ["online"],
      },
    ],
  },
  {
    slug: "tech",
    name: "Tech and IT",
    side: "professional",
    trades: [
      { slug: "web-developer", name: "Web developer", modes: ["online"] },
      {
        slug: "app-developer",
        name: "Mobile app developer",
        modes: ["online"],
      },
      {
        slug: "it-support",
        name: "IT support and networking",
        modes: ["home", "online"],
      },
      { slug: "data-analyst", name: "Data analyst", modes: ["online"] },
      {
        slug: "cybersecurity",
        name: "Cybersecurity consultant",
        modes: ["online"],
      },
    ],
  },
  {
    slug: "business",
    name: "Business and marketing",
    side: "professional",
    trades: [
      {
        slug: "hr-consultant",
        name: "HR consultant",
        modes: ["online", "walk_in"],
      },
      {
        slug: "accountant",
        name: "Accountant and bookkeeper",
        modes: ["online", "walk_in"],
      },
      {
        slug: "tax-consultant",
        name: "Tax consultant",
        modes: ["online", "walk_in"],
      },
      {
        slug: "business-plan-writer",
        name: "Business plan writer",
        modes: ["online"],
      },
      { slug: "digital-marketer", name: "Digital marketer", modes: ["online"] },
      {
        slug: "social-media-manager",
        name: "Social media manager",
        modes: ["online"],
      },
    ],
  },
  {
    slug: "legal-compliance",
    name: "Legal and compliance",
    side: "professional",
    trades: [
      {
        slug: "cac-agent",
        name: "Business registration (CAC)",
        modes: ["online", "walk_in"],
      },
      {
        slug: "scuml-agent",
        name: "SCUML registration",
        modes: ["online", "walk_in"],
      },
      {
        slug: "trademark-agent",
        name: "Trademark and patent registration",
        modes: ["online", "walk_in"],
      },
      {
        slug: "nafdac-agent",
        name: "NAFDAC and SON registration",
        modes: ["online", "walk_in"],
      },
      {
        slug: "compliance-consultant",
        name: "Compliance consultant",
        modes: ["online", "walk_in"],
      },
      {
        slug: "company-secretary",
        name: "Company secretary",
        modes: ["online", "walk_in"],
      },
    ],
  },
  {
    slug: "writing",
    name: "Writing and translation",
    side: "professional",
    trades: [
      {
        slug: "copywriter",
        name: "Copywriter and content writer",
        modes: ["online"],
      },
      {
        slug: "cv-writer",
        name: "CV and cover letter writer",
        modes: ["online"],
      },
      { slug: "translator", name: "Translator", modes: ["online"] },
    ],
  },
  {
    slug: "learning",
    name: "Lessons and tutoring",
    side: "professional",
    trades: [
      { slug: "home-tutor", name: "Home tutor", modes: ["home", "online"] },
      {
        slug: "music-teacher",
        name: "Music teacher",
        modes: ["home", "walk_in", "online"],
      },
      {
        slug: "coding-teacher",
        name: "Coding teacher",
        modes: ["online", "walk_in"],
      },
    ],
  },
];

/** Which side a group is on (groups without one are artisans). */
export const sideOf = (group: Pick<TradeGroup, "side">): Side =>
  group.side ?? "artisan";

export const artisanGroups = tradeGroups.filter((g) => sideOf(g) === "artisan");
export const professionalGroups = tradeGroups.filter(
  (g) => sideOf(g) === "professional",
);

export function findTrade(
  slug: string | null | undefined,
): (Trade & { group: TradeGroup }) | null {
  for (const group of tradeGroups) {
    const trade = group.trades.find((t) => t.slug === slug);
    if (trade) return { ...trade, group };
  }
  return null;
}
