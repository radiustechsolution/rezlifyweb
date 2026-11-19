/**
 * Artisan trades, grouped the way customers look for help.
 * Same list as the API's app/Support/Trades.php. Change both together, and never rename a slug:
 * businesses and rankings store them.
 */

/** How an artisan works with customers. */
export type ServiceMode = "home" | "walk_in" | "drop_off";

export type Trade = { slug: string; name: string; modes: ServiceMode[] };
export type TradeGroup = { slug: string; name: string; trades: Trade[] };

/** Most trades an artisan can add on top of their main one. */
export const MAX_EXTRA_TRADES = 2;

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
  ];

/** Short words for a mode, e.g. on a page: "Comes to you". */
export const modeShort: Record<ServiceMode, string> = {
  home: "Comes to you",
  walk_in: "Visit their place",
  drop_off: "Drop off and pick up",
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
];

export function findTrade(
  slug: string | null | undefined,
): (Trade & { group: TradeGroup }) | null {
  for (const group of tradeGroups) {
    const trade = group.trades.find((t) => t.slug === slug);
    if (trade) return { ...trade, group };
  }
  return null;
}
