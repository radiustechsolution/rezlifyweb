/**
 * Mock data shaped like the Laravel categories table.
 * Swapped for the real API later (counts will come from live listings).
 */

export type CategoryIconName = "phone" | "laptop" | "tv" | "bolt" | "home" | "basket" | "shirt" | "book" | "backpack" | "bricks" | "car" | "building";

export type SubCategory = {
  name: string;
  slug: string;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  icon: CategoryIconName;
  listingCount: number;
  children: SubCategory[];
};

export const rootCategories: Category[] = [
  {
    id: 1,
    name: "Phones & Tablets",
    slug: "phones-tablets",
    icon: "phone",
    listingCount: 12480,
    children: [
      { name: "Mobile Phones", slug: "mobile-phones" },
      { name: "Tablets", slug: "tablets" },
      { name: "Accessories", slug: "phone-tablet-accessories" },
    ],
  },
  {
    id: 2,
    name: "Computers",
    slug: "computers",
    icon: "laptop",
    listingCount: 6215,
    children: [
      { name: "Laptops", slug: "laptops" },
      { name: "Desktops & Monitors", slug: "desktops-monitors" },
      { name: "Accessories", slug: "computer-accessories" },
    ],
  },
  {
    id: 3,
    name: "TV, Audio & Gaming",
    slug: "tv-audio-gaming",
    icon: "tv",
    listingCount: 4390,
    children: [
      { name: "TVs", slug: "tvs" },
      { name: "Speakers", slug: "speakers-sound-systems" },
      { name: "Gaming", slug: "video-games-consoles" },
      { name: "Cameras", slug: "cameras" },
    ],
  },
  {
    id: 4,
    name: "Power & Solar",
    slug: "power-solar",
    icon: "bolt",
    listingCount: 3870,
    children: [
      { name: "Generators", slug: "generators" },
      { name: "Inverters", slug: "inverters-batteries" },
      { name: "Solar Panels", slug: "solar-panels" },
    ],
  },
  {
    id: 5,
    name: "Home & Appliances",
    slug: "home-appliances",
    icon: "home",
    listingCount: 7105,
    children: [
      { name: "Kitchen", slug: "kitchen-appliances" },
      { name: "Appliances", slug: "appliances" },
      { name: "Furniture", slug: "furniture" },
      { name: "Kitchenware & Decor", slug: "kitchenware-decor" },
    ],
  },
  {
    id: 9,
    name: "Food & Groceries",
    slug: "food-groceries",
    icon: "basket",
    listingCount: 0,
    children: [
      { name: "Rice & Grains", slug: "rice-grains-flour" },
      { name: "Oils & Spices", slug: "oils-spices-seasoning" },
      { name: "Provisions", slug: "provisions" },
      { name: "Drinks & Water", slug: "drinks-water" },
      { name: "Fresh Food", slug: "fresh-food" },
      { name: "Meat, Fish & Frozen", slug: "meat-fish-frozen" },
      { name: "Baby Food", slug: "baby-food" },
      { name: "Household Supplies", slug: "household-supplies" },
    ],
  },
  {
    id: 6,
    name: "Fashion & Beauty",
    slug: "fashion-beauty",
    icon: "shirt",
    listingCount: 9640,
    children: [
      { name: "Men", slug: "mens-fashion" },
      { name: "Women", slug: "womens-fashion" },
      { name: "Hair & Wigs", slug: "hair-wigs" },
      { name: "Beauty", slug: "beauty-personal-care" },
    ],
  },
  {
    id: 7,
    name: "Books & Education",
    slug: "books-education",
    icon: "book",
    listingCount: 2755,
    children: [
      { name: "Textbooks", slug: "textbooks" },
      { name: "Novels", slug: "novels-general-books" },
      { name: "Past Questions", slug: "past-questions-study-materials" },
    ],
  },
  {
    id: 8,
    name: "Students & Kids",
    slug: "students-kids",
    icon: "backpack",
    listingCount: 1980,
    children: [
      { name: "Hostel", slug: "hostel-essentials" },
      { name: "Baby Gear", slug: "baby-gear" },
      { name: "Kids & Toys", slug: "kids-clothing-toys" },
    ],
  },
  {
    id: 10,
    name: "Building Materials",
    slug: "building-materials",
    icon: "bricks",
    listingCount: 0,
    children: [
      { name: "Cement & Blocks", slug: "cement-blocks" },
      { name: "Sand & Stones", slug: "sand-stones" },
      { name: "Iron & Steel", slug: "iron-steel" },
      { name: "Roofing & Wood", slug: "roofing-wood" },
      { name: "Tiles & Paint", slug: "tiles-paint" },
      { name: "Plumbing & Electrical", slug: "plumbing-electrical" },
      { name: "Doors, Windows & Gates", slug: "doors-windows" },
    ],
  },
  {
    id: 11,
    name: "Vehicles",
    slug: "vehicles",
    icon: "car",
    listingCount: 0,
    children: [
      { name: "Cars", slug: "cars" },
      { name: "Motorcycles", slug: "motorcycles" },
      { name: "Tricycles (Keke)", slug: "tricycles" },
      { name: "Buses & Vans", slug: "buses-vans" },
      { name: "Trucks & Trailers", slug: "trucks-trailers" },
      { name: "Farm & Site Machines", slug: "machines" },
      { name: "Vehicle Parts", slug: "vehicle-parts" },
    ],
  },
  {
    id: 12,
    name: "Property",
    slug: "property",
    icon: "building",
    listingCount: 0,
    children: [
      { name: "House for rent", slug: "house-rent" },
      { name: "House for sale", slug: "house-sale" },
      { name: "Short let", slug: "short-let" },
      { name: "Land", slug: "land" },
      { name: "Shop or office", slug: "shop-office" },
      { name: "Roommate", slug: "roommate" },
    ],
  },
];

const under = (root: string, slug: string) => rootCategories.some((c) => c.slug === root && c.children.some((s) => s.slug === slug));
/** Vehicles, parts and property: no payment on Rezlify, buyers chat or call. */
export const isChatOnly = (slug: string) => under("vehicles", slug) || under("property", slug);
export const isProperty = (slug: string) => under("property", slug);
