import { rangeLabel } from "@/lib/search-params";
import { chartFor, sizeLabel, sizeValues } from "@/lib/sizes";
import { rootCategories, isProperty } from "./categories";

/**
 * The details sellers fill per sub-category, and which conditions fit each one.
 * Mirrors the Laravel CategorySeeder exactly; keep the two in sync.
 *
 * A detail with `showWhen` only appears for some answers to another detail:
 * { type: ["Shoes"] } means "only when Type is Shoes".
 */

export type FieldType = "text" | "number" | "select" | "boolean" | "date";

export type CategoryField = {
  /** Picked from a list staff keep: "car", or "car:make" for the models of the chosen make. A missing one can be typed. */
  list?: string;
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  required?: boolean;
  /** Offered as a search filter (select and yes/no details). */
  filterable?: boolean;
  showWhen?: Record<string, string[]>;
};

type Opts = { required?: boolean; filterable?: boolean; when?: Record<string, string[]> };

const sel = (key: string, label: string, options: string[], o: Opts = {}): CategoryField => ({
  key, label, type: "select", options, required: o.required, filterable: o.filterable ?? true, showWhen: o.when,
});
const txt = (key: string, label: string, o: Opts = {}): CategoryField => ({
  key, label, type: "text", required: o.required, filterable: o.filterable ?? false, showWhen: o.when,
});
const num = (key: string, label: string, o: Opts = {}): CategoryField => ({
  key, label, type: "number", required: o.required, filterable: o.filterable ?? false, showWhen: o.when,
});
const date = (key: string, label: string, o: Opts = {}): CategoryField => ({
  key, label, type: "date", required: o.required, filterable: false, showWhen: o.when,
});
const bool = (key: string, label: string, o: Opts = {}): CategoryField => ({
  key, label, type: "boolean", filterable: o.filterable ?? true, showWhen: o.when,
});
const req = { required: true };

/* --------------------------------- options -------------------------------- */

const PHONE_BRANDS = ["Apple", "Samsung", "Tecno", "Infinix", "itel", "Xiaomi", "Redmi", "Oppo", "Vivo", "Realme", "Google Pixel", "OnePlus", "Nokia", "Huawei", "Other"];
const STORAGE = ["16GB", "32GB", "64GB", "128GB", "256GB", "512GB", "1TB"];
const PHONE_RAM = ["2GB", "3GB", "4GB", "6GB", "8GB", "12GB", "16GB"];
const LAPTOP_BRANDS = ["Apple", "HP", "Dell", "Lenovo", "Asus", "Acer", "Microsoft", "Samsung", "Toshiba", "Other"];
const PROCESSORS = [
  "Intel Celeron / Pentium", "Intel Core i3", "Intel Core i5", "Intel Core i7", "Intel Core i9", "Intel Core Ultra",
  "AMD Ryzen 3", "AMD Ryzen 5", "AMD Ryzen 7", "AMD Ryzen 9", "Apple M1", "Apple M2", "Apple M3", "Apple M4", "Other",
];
const LAPTOP_RAM = ["4GB", "8GB", "12GB", "16GB", "24GB", "32GB", "64GB"];
const LAPTOP_STORAGE = ["128GB", "256GB", "512GB", "1TB", "2TB"];
const COLOURS = ["Black", "White", "Grey", "Silver", "Gold", "Rose gold", "Blue", "Navy", "Green", "Red", "Pink", "Purple", "Yellow", "Orange", "Brown", "Beige / Cream", "Multicolour", "Other"];
const SCREEN = ["No scratches", "Light scratches", "Cracked"];
const MEN_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL and above"];
// Sizes are stored one way and shown in each person's chosen sizing (see lib/sizes.ts).
const WOMEN_SIZES = sizeValues.women_clothing;
const MEN_SHOES = sizeValues.men_shoes;
const WOMEN_SHOES = sizeValues.women_shoes;
const FABRICS = ["Cotton", "Linen", "Denim", "Wool", "Polyester", "Ankara / Wax print", "Lace", "Aso-oke", "Silk / Satin", "Chiffon", "Leather", "Other"];
const KID_AGES = ["0-6 months", "6-12 months", "1-2 years", "3-4 years", "5-6 years", "7-9 years", "10-12 years", "13+ years"];
const COMPUTER = ["Desktop", "All-in-one", "Mac mini / Mac Studio"];
const WITH_SCREEN = ["Monitor", "All-in-one"];
const HAIR = ["Wig", "Hair extensions / Bundles"];
const WEARABLE = ["Clothing", "Native wear"];

// Food: how it's sold, including the market measures people use.
const FOOD_UNITS = [
  "Bag", "Half bag", "Carton", "Pack", "Crate", "Bottle", "Keg / gallon", "Tin", "Sachet", "Roll", "Piece",
  "Kg", "Litre", "Mudu", "Derica", "Paint bucket", "Basket", "Tuber", "Bunch", "Dozen", "Other",
];

/** The questions every grocery has (mirrors CategorySeeder::grocery). */
const grocery = (types: string[], packaged = true): CategoryField[] =>
  [
    sel("type", "Type", types, req),
    packaged ? txt("brand", "Brand") : null,
    txt("pack_size", "Size (e.g. 50kg, 25 litres, carton of 40)", { required: packaged }),
    sel("unit", "Sold per", FOOD_UNITS, req),
    sel("sale_type", "Retail or wholesale", ["Retail", "Wholesale"], req),
    num("min_order", "Minimum order (wholesale)", { when: { sale_type: ["Wholesale"] } }),
    packaged ? date("best_before", "Best before") : null,
    packaged ? txt("nafdac", "NAFDAC number") : null,
  ].filter((f): f is CategoryField => f !== null);

const VEHICLE_YEARS = Array.from({ length: 48 }, (_, i) => String(2027 - i));

export const categoryFields: Record<string, CategoryField[]> = {
  "house-rent": [
    sel("property_type", "Property type", ["Single room", "Self contain", "Mini flat", "1 bedroom flat", "2 bedroom flat", "3 bedroom flat", "4 bedroom flat", "Duplex", "Bungalow", "Other"], { required: true, filterable: true }),
    sel("bedrooms", "Bedrooms", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], { required: true, filterable: true }),
    sel("bathrooms", "Bathrooms", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], { filterable: false }),
    sel("toilets", "Toilets", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], { filterable: false }),
    sel("furnishing", "Furnishing", ["Unfurnished", "Semi furnished", "Furnished"], { filterable: true }),
    txt("landmark", "Street or landmark", { required: true }),
    bool("water", "Steady water", { filterable: false }),
    bool("prepaid", "Prepaid meter", { filterable: false }),
    bool("fenced", "Fenced", { filterable: false }),
    bool("parking", "Parking", { filterable: false }),
    bool("security", "Security", { filterable: false }),
    bool("borehole", "Borehole", { filterable: false }),
    bool("tiled", "Tiled", { filterable: false }),
    bool("wardrobes", "Wardrobes", { filterable: false }),
    sel("poster", "Listed by", ["Owner", "Agent", "Current tenant"], { required: true, filterable: true }),
    num("agency_fee", "Agency fee (\u20a6)", { filterable: false }),
    num("agreement_fee", "Agreement fee (\u20a6)", { filterable: false }),
    num("caution_fee", "Caution deposit (\u20a6)", { filterable: false }),
    num("service_charge", "Service charge (\u20a6)", { filterable: false }),
  ],
  "house-sale": [
    sel("property_type", "Property type", ["Bungalow", "Duplex", "Block of flats", "Semi-detached", "Terrace", "Flat", "Uncompleted building", "Other"], { required: true, filterable: true }),
    sel("bedrooms", "Bedrooms", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], { required: true, filterable: true }),
    sel("bathrooms", "Bathrooms", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], { filterable: false }),
    sel("toilets", "Toilets", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], { filterable: false }),
    sel("furnishing", "Furnishing", ["Unfurnished", "Semi furnished", "Furnished"], { filterable: true }),
    sel("title_doc", "Title document", ["C of O", "Governor's consent", "Deed of assignment", "Survey plan", "Family receipt", "None yet"], { filterable: true }),
    txt("landmark", "Street or landmark", { required: true }),
    bool("water", "Steady water", { filterable: false }),
    bool("prepaid", "Prepaid meter", { filterable: false }),
    bool("fenced", "Fenced", { filterable: false }),
    bool("parking", "Parking", { filterable: false }),
    bool("security", "Security", { filterable: false }),
    bool("borehole", "Borehole", { filterable: false }),
    bool("tiled", "Tiled", { filterable: false }),
    bool("wardrobes", "Wardrobes", { filterable: false }),
    sel("poster", "Listed by", ["Owner", "Agent", "Current tenant"], { required: true, filterable: true }),
    num("agency_fee", "Agency fee (\u20a6)", { filterable: false }),
    num("agreement_fee", "Agreement fee (\u20a6)", { filterable: false }),
  ],
  "short-let": [
    sel("property_type", "Property type", ["Room", "Studio", "1 bedroom flat", "2 bedroom flat", "3 bedroom flat", "Whole house", "Other"], { required: true, filterable: true }),
    sel("bedrooms", "Bedrooms", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], { required: true, filterable: true }),
    sel("bathrooms", "Bathrooms", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], { filterable: false }),
    sel("toilets", "Toilets", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], { filterable: false }),
    sel("furnishing", "Furnishing", ["Unfurnished", "Semi furnished", "Furnished"], { filterable: true }),
    txt("landmark", "Street or landmark", { required: true }),
    bool("water", "Steady water", { filterable: false }),
    bool("prepaid", "Prepaid meter", { filterable: false }),
    bool("fenced", "Fenced", { filterable: false }),
    bool("parking", "Parking", { filterable: false }),
    bool("security", "Security", { filterable: false }),
    bool("borehole", "Borehole", { filterable: false }),
    bool("tiled", "Tiled", { filterable: false }),
    bool("wardrobes", "Wardrobes", { filterable: false }),
    sel("poster", "Listed by", ["Owner", "Agent", "Current tenant"], { required: true, filterable: true }),
    num("caution_fee", "Caution deposit (\u20a6)", { filterable: false }),
    num("service_charge", "Service charge (\u20a6)", { filterable: false }),
  ],
  "land": [
    sel("property_type", "Property type", ["Residential", "Commercial", "Farm land", "Mixed use", "Other"], { required: true, filterable: true }),
    txt("land_size", "Size (e.g. 1 plot, 100 x 100 ft)", { required: true }),
    sel("title_doc", "Title document", ["C of O", "Governor's consent", "Deed of assignment", "Survey plan", "Family receipt", "None yet"], { filterable: true }),
    txt("landmark", "Street or landmark", { required: true }),
    bool("fenced", "Fenced", { filterable: false }),
    sel("poster", "Listed by", ["Owner", "Agent", "Current tenant"], { required: true, filterable: true }),
    num("agency_fee", "Agency fee (\u20a6)", { filterable: false }),
    num("agreement_fee", "Agreement fee (\u20a6)", { filterable: false }),
  ],
  "shop-office": [
    sel("property_type", "Property type", ["Shop", "Office", "Warehouse", "Hall", "Other"], { required: true, filterable: true }),
    txt("land_size", "Size (e.g. 10 x 12 ft)"),
    txt("landmark", "Street or landmark", { required: true }),
    bool("water", "Steady water", { filterable: false }),
    bool("prepaid", "Prepaid meter", { filterable: false }),
    bool("fenced", "Fenced", { filterable: false }),
    bool("parking", "Parking", { filterable: false }),
    bool("security", "Security", { filterable: false }),
    bool("borehole", "Borehole", { filterable: false }),
    bool("tiled", "Tiled", { filterable: false }),
    bool("wardrobes", "Wardrobes", { filterable: false }),
    sel("poster", "Listed by", ["Owner", "Agent", "Current tenant"], { required: true, filterable: true }),
    num("agency_fee", "Agency fee (\u20a6)", { filterable: false }),
    num("agreement_fee", "Agreement fee (\u20a6)", { filterable: false }),
    num("caution_fee", "Caution deposit (\u20a6)", { filterable: false }),
    num("service_charge", "Service charge (\u20a6)", { filterable: false }),
  ],
  "roommate": [
    sel("property_type", "Property type", ["Own room", "Shared room"], { required: true, filterable: true }),
    sel("furnishing", "Furnishing", ["Unfurnished", "Semi furnished", "Furnished"], { filterable: true }),
    sel("wanted", "Who can apply", ["Male", "Female", "Anyone"], { required: true, filterable: true }),
    txt("landmark", "Street or landmark", { required: true }),
    bool("water", "Steady water", { filterable: false }),
    bool("prepaid", "Prepaid meter", { filterable: false }),
    bool("fenced", "Fenced", { filterable: false }),
    bool("parking", "Parking", { filterable: false }),
    bool("security", "Security", { filterable: false }),
    bool("borehole", "Borehole", { filterable: false }),
    bool("tiled", "Tiled", { filterable: false }),
    bool("wardrobes", "Wardrobes", { filterable: false }),
    sel("poster", "Listed by", ["Owner", "Agent", "Current tenant"], { required: true, filterable: true }),
    num("caution_fee", "Caution deposit (\u20a6)", { filterable: false }),
    num("service_charge", "Service charge (\u20a6)", { filterable: false }),
  ],
  "cars": [
    { ...txt("make", "Make", { required: true, filterable: true }), list: "car" },
    { ...txt("model", "Model", { required: true, filterable: true }), list: "car:make" },
    sel("year", "Year", VEHICLE_YEARS, { required: true, filterable: true }),
    txt("trim", "Trim (e.g. SE, XLE)"),
    num("mileage", "Mileage (km)", { filterable: true }),
    sel("transmission", "Gear", ["Automatic", "Manual"], { filterable: true }),
    sel("fuel", "Fuel", ["Petrol", "Diesel", "Hybrid", "Electric", "CNG"], { filterable: true }),
    txt("engine", "Engine size (e.g. 2.5L)"),
    sel("body", "Body", ["Saloon", "SUV", "Hatchback", "Wagon", "Coupe", "Convertible", "Pickup", "Minivan"], { filterable: true }),
    sel("colour", "Colour", ["Black", "White", "Grey", "Silver", "Gold", "Blue", "Navy", "Green", "Red", "Wine", "Brown", "Beige / Cream", "Yellow", "Orange", "Other"], { filterable: true }),
    sel("duty_paid", "Customs duty paid", ["Yes", "No"], { filterable: false }),
    sel("registered", "Registered", ["Yes", "No"], { filterable: false }),
    sel("history", "Accident or repaint", ["No", "Repainted", "Small accident, repaired", "Big accident, repaired"], { filterable: false }),
    bool("documents", "Original documents", { filterable: false }),
    bool("ac", "AC works", { filterable: false }),
    bool("leather", "Leather seats", { filterable: false }),
    bool("camera", "Reverse camera", { filterable: false }),
    bool("sunroof", "Sunroof", { filterable: false }),
    bool("keyless", "Keyless start", { filterable: false }),
  ],
  "motorcycles": [
    { ...txt("make", "Make", { required: true, filterable: true }), list: "motorcycle" },
    txt("model", "Model", { filterable: true }),
    sel("year", "Year", VEHICLE_YEARS, { required: true, filterable: true }),
    num("engine_cc", "Engine size (cc)"),
    num("mileage", "Mileage (km)", { filterable: true }),
    sel("colour", "Colour", ["Black", "White", "Grey", "Silver", "Gold", "Blue", "Navy", "Green", "Red", "Wine", "Brown", "Beige / Cream", "Yellow", "Orange", "Other"], { filterable: true }),
    sel("registered", "Registered", ["Yes", "No"], { filterable: false }),
  ],
  "tricycles": [
    { ...txt("make", "Make", { required: true, filterable: true }), list: "keke" },
    txt("model", "Model", { filterable: true }),
    sel("year", "Year", VEHICLE_YEARS, { required: true, filterable: true }),
    sel("use", "Use", ["Passenger", "Cargo"], { required: true, filterable: true }),
    sel("fuel", "Fuel", ["Petrol", "CNG", "Electric"], { filterable: true }),
    sel("registered", "Registered", ["Yes", "No"], { filterable: false }),
  ],
  "buses-vans": [
    { ...txt("make", "Make", { required: true, filterable: true }), list: "bus" },
    { ...txt("model", "Model", { required: true, filterable: true }), list: "bus:make" },
    sel("year", "Year", VEHICLE_YEARS, { required: true, filterable: true }),
    num("seats", "Number of seats"),
    sel("use", "Use", ["Passenger", "Goods"], { filterable: true }),
    sel("transmission", "Gear", ["Automatic", "Manual"], { filterable: true }),
    sel("fuel", "Fuel", ["Petrol", "Diesel", "Hybrid", "Electric", "CNG"], { filterable: true }),
    num("mileage", "Mileage (km)", { filterable: true }),
    sel("colour", "Colour", ["Black", "White", "Grey", "Silver", "Gold", "Blue", "Navy", "Green", "Red", "Wine", "Brown", "Beige / Cream", "Yellow", "Orange", "Other"], { filterable: true }),
    sel("duty_paid", "Customs duty paid", ["Yes", "No"], { filterable: false }),
    sel("registered", "Registered", ["Yes", "No"], { filterable: false }),
    bool("ac", "AC works", { filterable: false }),
  ],
  "trucks-trailers": [
    { ...txt("make", "Make", { required: true, filterable: true }), list: "truck" },
    txt("model", "Model", { filterable: true }),
    sel("year", "Year", VEHICLE_YEARS, { required: true, filterable: true }),
    sel("kind", "Kind", ["Tipper", "Flatbed", "Tanker", "Container carrier", "Trailer", "Box truck", "Other"], { required: true, filterable: true }),
    num("tonnes", "Tonnes"),
    sel("transmission", "Gear", ["Automatic", "Manual"], { filterable: true }),
    num("mileage", "Mileage (km)", { filterable: true }),
    sel("registered", "Registered", ["Yes", "No"], { filterable: false }),
  ],
  "machines": [
    { ...txt("make", "Make", { required: true, filterable: true }), list: "machine" },
    txt("model", "Model", { filterable: true }),
    sel("year", "Year", VEHICLE_YEARS, { filterable: true }),
    sel("kind", "Kind", ["Tractor", "Excavator", "Loader", "Bulldozer", "Grader", "Roller", "Forklift", "Crane", "Other"], { required: true, filterable: true }),
    num("hours", "Hours used"),
  ],
  "vehicle-parts": [
    { ...txt("group", "Part group", { required: true, filterable: true }), list: "part" },
    { ...txt("part", "Part", { required: true, filterable: true }), list: "part:group" },
    sel("fit", "It fits", ["A particular vehicle", "Any vehicle"], { required: true, filterable: false }),
    sel("position", "Position", ["Front", "Rear", "Left", "Right", "Both"], { filterable: false }),
    sel("quality", "Quality", ["Original", "Aftermarket"], { filterable: true }),
    txt("brand", "Brand"),
    txt("part_number", "Part number"),
    txt("tyre_size", "Size (e.g. 205/55 R16)", { when: {"group": ["Tyres & wheels"]} }),
    num("battery_ah", "Battery capacity (Ah)", { when: {"part": ["Battery"]} }),
    txt("oil_grade", "Grade (e.g. 5W-30)", { when: {"group": ["Oils & fluids"]} }),
    num("litres", "Litres", { when: {"group": ["Oils & fluids"]} }),
  ],
  "rice-grains-flour": grocery(["Rice", "Beans", "Garri", "Semovita", "Flour", "Yam flour (elubo)", "Poundo yam", "Oats", "Corn / maize", "Millet", "Other"]),
  "oils-spices-seasoning": grocery(["Vegetable oil", "Palm oil", "Groundnut oil", "Seasoning cubes", "Spices", "Tomato paste", "Salt", "Other"]),
  provisions: grocery(["Noodles", "Pasta / spaghetti", "Cereal", "Milk", "Sugar", "Tea / coffee", "Beverage drinks (Milo, Bournvita…)", "Biscuits & snacks", "Canned food", "Other"]),
  "drinks-water": grocery(["Soft drinks", "Malt", "Juice", "Energy drinks", "Bottled water", "Sachet water", "Yoghurt", "Other"]),
  "fresh-food": grocery(["Yam", "Other tubers", "Pepper & tomatoes", "Onions", "Vegetables", "Fruits", "Plantain", "Eggs", "Other"], false),
  "meat-fish-frozen": [
    ...grocery(["Frozen chicken", "Turkey", "Frozen fish", "Dried / smoked fish", "Beef / goat meat", "Snails", "Other"], false),
    sel("kept", "Kept", ["Frozen", "Fresh", "Dried / smoked"], req),
  ],
  "baby-food": grocery(["Infant formula", "Baby cereal", "Other"]),
  "household-supplies": grocery(["Detergent", "Soap", "Tissue", "Cleaning products", "Air freshener", "Other"]),

  "cement-blocks": [
    sel("type", "Type", ["Cement", "Blocks", "Interlocking stones", "Other"], req),
    txt("brand", "Brand (e.g. Dangote, BUA)"),
    sel("unit", "Sold per", ["Bag", "Piece", "Trip", "Tonne"], req),
  ],
  "sand-stones": [
    sel("type", "Type", ["Sharp sand", "Plaster sand", "Filling sand / laterite", "Granite", "Gravel", "Stone dust", "Other"], req),
    txt("size", "Load size (e.g. 20 tonnes)"),
    sel("unit", "Sold per", ["Trip", "Tonne", "Bag"], req),
  ],
  "iron-steel": [
    sel("type", "Type", ["Iron rods", "BRC mesh", "Binding wire", "Pipes & angle iron", "Steel sheets", "Nails", "Other"], req),
    txt("brand", "Brand"),
    txt("size", "Size (e.g. 12mm)"),
    sel("unit", "Sold per", ["Length", "Tonne", "Roll", "Bag", "Piece"], req),
  ],
  "roofing-wood": [
    sel("type", "Type", ["Roofing sheets", "Stone-coated roofing", "Planks", "Plywood / boards", "POP & ceiling", "Gutters", "Other"], req),
    txt("brand", "Brand"),
    txt("size", "Size or gauge"),
    sel("unit", "Sold per", ["Piece", "Metre", "Bundle", "Square metre", "Bag"], req),
  ],
  "tiles-paint": [
    sel("type", "Type", ["Floor tiles", "Wall tiles", "Paint", "Screeding / putty", "Tile adhesive", "Wallpaper", "Other"], req),
    txt("brand", "Brand"),
    txt("size", "Size (e.g. 60 x 60cm, 20 litres)"),
    sel("unit", "Sold per", ["Carton", "Square metre", "Bucket", "Bag", "Piece"], req),
  ],
  "plumbing-electrical": [
    sel("type", "Type", ["Pipes & fittings", "Water tank", "Water pump", "Toilet & basin", "Cables & wires", "Switches & sockets", "Lighting", "Other"], req),
    txt("brand", "Brand"),
    txt("size", "Size or rating"),
    sel("unit", "Sold per", ["Piece", "Roll", "Length", "Set", "Pack"], req),
  ],
  "doors-windows": [
    sel("type", "Type", ["Security door", "Wooden door", "Aluminium window", "Burglary proof", "Gate", "Glass", "Other"], req),
    txt("size", "Size"),
    sel("unit", "Sold per", ["Piece", "Set", "Square metre"], req),
  ],
  "mobile-phones": [
    sel("brand", "Brand", PHONE_BRANDS, req),
    txt("model", "Model (e.g. iPhone 13 Pro)", req),
    sel("storage", "Storage", STORAGE, req),
    sel("ram", "RAM", PHONE_RAM),
    sel("colour", "Colour", COLOURS),
    num("battery_health", "Battery health (%)"),
    sel("screen", "Screen", SCREEN),
    sel("sim", "SIM", ["Single SIM", "Dual SIM", "eSIM only", "SIM + eSIM"]),
    bool("box", "Comes with box", { filterable: false }),
  ],
  tablets: [
    sel("brand", "Brand", ["Apple", "Samsung", "Lenovo", "Xiaomi", "Huawei", "Amazon", "Tecno", "Infinix", "Other"], req),
    txt("model", "Model (e.g. iPad Air 5)", req),
    sel("storage", "Storage", STORAGE, req),
    sel("connectivity", "Connectivity", ["Wi-Fi only", "Wi-Fi + Cellular"]),
    sel("colour", "Colour", COLOURS),
    sel("screen", "Screen", SCREEN),
    bool("pen", "Comes with pen / pencil", { filterable: false }),
  ],
  "phone-tablet-accessories": [
    sel("type", "Type", ["Charger", "Power bank", "Earbuds / Headphones", "Smartwatch", "Phone case", "Screen protector", "Cable", "Other"], req),
    txt("brand", "Brand"),
    txt("compatible_with", "Works with (e.g. iPhone 13, Type-C phones)", { when: { type: ["Charger", "Phone case", "Screen protector", "Cable"] } }),
    sel("capacity_mah", "Capacity", ["5,000mAh", "10,000mAh", "20,000mAh", "30,000mAh", "40,000mAh+"], { when: { type: ["Power bank"] } }),
  ],
  laptops: [
    sel("brand", "Brand", LAPTOP_BRANDS, req),
    txt("model", "Model (e.g. HP EliteBook 840 G5)", req),
    sel("processor", "Processor", PROCESSORS, req),
    sel("ram", "RAM", LAPTOP_RAM, req),
    sel("storage", "Storage", LAPTOP_STORAGE, req),
    sel("storage_type", "Storage type", ["SSD", "HDD", "SSD + HDD"]),
    sel("graphics", "Graphics", ["Built-in", "NVIDIA graphics card", "AMD graphics card"]),
    sel("screen_size", "Screen size", ['11-12"', '13-14"', '15-16"', '17"+']),
    bool("touchscreen", "Touchscreen"),
    bool("backlit_keyboard", "Backlit keyboard"),
    sel("battery", "Battery lasts", ["Under 1 hour", "1-3 hours", "3-5 hours", "5+ hours"], { filterable: false }),
  ],
  "desktops-monitors": [
    sel("type", "Type", ["Desktop", "All-in-one", "Monitor", "Mac mini / Mac Studio"], req),
    txt("brand", "Brand"),
    sel("processor", "Processor", PROCESSORS, { when: { type: COMPUTER } }),
    sel("ram", "RAM", LAPTOP_RAM, { when: { type: COMPUTER } }),
    sel("storage", "Storage", LAPTOP_STORAGE, { when: { type: COMPUTER } }),
    sel("screen_size", "Screen size", ['19-22"', '23-24"', '27"', '32"+'], { when: { type: WITH_SCREEN } }),
    sel("resolution", "Resolution", ["HD", "Full HD (1080p)", "2K / QHD", "4K"], { when: { type: WITH_SCREEN } }),
  ],
  "computer-accessories": [
    sel("type", "Type", ["Keyboard", "Mouse", "Laptop bag", "Charger", "External drive / Flash", "Printer", "Router / MiFi", "UPS", "Other"], req),
    txt("brand", "Brand"),
    sel("capacity", "Capacity", ["16GB", "32GB", "64GB", "128GB", "256GB", "512GB", "1TB", "2TB+"], { when: { type: ["External drive / Flash"] } }),
  ],
  tvs: [
    sel("brand", "Brand", ["Samsung", "LG", "Hisense", "Sony", "TCL", "Polystar", "Scanfrost", "Other"], req),
    num("screen_size", "Screen size (inches)", { required: true, filterable: true }),
    sel("resolution", "Resolution", ["HD", "Full HD", "4K UHD", "8K"]),
    sel("display", "Display", ["LED", "QLED", "OLED", "Other"]),
    bool("smart_tv", "Smart TV"),
  ],
  "speakers-sound-systems": [
    sel("type", "Type", ["Bluetooth speaker", "Soundbar", "Home theatre", "Sound system", "Other"], req),
    txt("brand", "Brand"),
    bool("bluetooth", "Bluetooth"),
  ],
  "video-games-consoles": [
    sel("type", "Type", ["Console", "Game", "Controller", "Accessory"], req),
    sel("platform", "Platform", ["PlayStation 5", "PlayStation 4", "Xbox Series X|S", "Xbox One", "Nintendo Switch", "PC", "Other"], req),
    sel("edition", "Edition", ["Disc", "Digital (no disc drive)", "Slim", "Pro"], { when: { type: ["Console"] } }),
    sel("console_storage", "Storage", ["500GB", "825GB", "1TB", "2TB"], { when: { type: ["Console"] } }),
    num("controllers", "Controllers included", { when: { type: ["Console"] } }),
    txt("game_title", "Game title (e.g. FC 25)", { when: { type: ["Game"] } }),
  ],
  cameras: [
    sel("type", "Type", ["DSLR", "Mirrorless", "Action camera", "Lens", "Drone", "Accessory"], req),
    sel("brand", "Brand", ["Canon", "Nikon", "Sony", "Fujifilm", "Panasonic", "GoPro", "DJI", "Other"]),
    txt("model", "Model"),
    txt("mount", "Lens mount (e.g. Canon EF)", { when: { type: ["Lens"] } }),
  ],
  generators: [
    txt("brand", "Brand", req),
    num("capacity_kva", "Capacity (kVA)", { required: true, filterable: true }),
    sel("fuel_type", "Fuel type", ["Petrol", "Diesel", "Gas", "Dual fuel"], req),
    sel("start", "Starting", ["Manual (pull)", "Key start", "Remote start"]),
    bool("soundproof", "Soundproof"),
  ],
  "inverters-batteries": [
    sel("type", "Type", ["Inverter", "Battery", "Inverter + battery set", "Power station"], req),
    num("capacity_kva", "Capacity (kVA)", { filterable: true, when: { type: ["Inverter", "Inverter + battery set", "Power station"] } }),
    sel("battery_type", "Battery type", ["Lithium", "Tubular", "Gel / AGM"], { when: { type: ["Battery", "Inverter + battery set", "Power station"] } }),
    num("battery_ah", "Battery capacity (Ah)", { when: { type: ["Battery", "Inverter + battery set"] } }),
    txt("brand", "Brand"),
  ],
  "solar-panels": [
    num("wattage", "Wattage per panel (W)", { required: true, filterable: true }),
    sel("panel_type", "Panel type", ["Monocrystalline", "Polycrystalline", "Not sure"]),
    num("quantity_in_set", "Panels in this listing"),
  ],
  "kitchen-appliances": [
    sel("type", "Type", ["Fridge", "Freezer", "Microwave", "Blender", "Gas cooker", "Oven", "Air fryer", "Other"], req),
    txt("brand", "Brand"),
    num("capacity_litres", "Capacity (litres)", { filterable: true, when: { type: ["Fridge", "Freezer", "Microwave", "Oven"] } }),
    sel("burners", "Burners", ["2", "3", "4", "5", "6"], { when: { type: ["Gas cooker"] } }),
    bool("inverter", "Inverter (saves power)", { when: { type: ["Fridge", "Freezer"] } }),
  ],
  appliances: [
    sel("type", "Type", ["Air conditioner", "Washing machine", "Fan", "Rechargeable fan / lamp", "Iron", "Water dispenser", "Vacuum cleaner", "Other"], req),
    txt("brand", "Brand"),
    sel("ac_capacity", "Capacity", ["1HP", "1.5HP", "2HP", "2.5HP", "3HP and above"], { when: { type: ["Air conditioner"] } }),
    sel("ac_type", "AC type", ["Split", "Window", "Standing", "Portable"], { when: { type: ["Air conditioner"] } }),
    bool("inverter", "Inverter (saves power)", { when: { type: ["Air conditioner", "Washing machine"] } }),
    num("capacity_kg", "Load (kg)", { when: { type: ["Washing machine"] } }),
    sel("loading", "Loading", ["Front load", "Top load", "Twin tub"], { when: { type: ["Washing machine"] } }),
  ],
  furniture: [
    sel("type", "Type", ["Bed", "Mattress", "Sofa", "Chair", "Table", "Wardrobe", "Shelf", "Office furniture", "Other"], req),
    sel("bed_size", "Size", ["Single (3.5ft)", "Double (4.5ft)", "Queen (5ft)", "King (6ft)"], { when: { type: ["Bed", "Mattress"] } }),
    num("thickness_inches", "Thickness (inches)", { when: { type: ["Mattress"] } }),
    sel("seats", "Seats", ["1 seater", "2 seater", "3 seater", "L-shape", "5 seater set", "7 seater set and above"], { when: { type: ["Sofa"] } }),
    sel("material", "Material", ["Wood", "Metal", "Glass", "Plastic", "Fabric", "Leather", "Foam", "Mixed"], {
      when: { type: ["Bed", "Sofa", "Chair", "Table", "Wardrobe", "Shelf", "Office furniture", "Other"] },
    }),
    sel("colour", "Colour", COLOURS),
  ],
  "kitchenware-decor": [txt("type", "What is it?", req), sel("colour", "Colour", COLOURS)],
  "mens-fashion": [
    sel("type", "Type", ["Clothing", "Native wear", "Shoes", "Watches", "Bags", "Accessories"], req),
    sel("item", "Item", ["T-shirt", "Shirt", "Polo", "Trousers", "Jeans", "Shorts", "Suit / Blazer", "Jacket / Hoodie", "Joggers / Tracksuit", "Underwear / Singlet", "Other"], { required: true, when: { type: ["Clothing"] } }),
    sel("native_style", "Style", ["Agbada", "Senator", "Kaftan", "Dashiki", "Buba & sokoto", "Other"], { required: true, when: { type: ["Native wear"] } }),
    sel("size", "Size", MEN_SIZES, { when: { type: WEARABLE } }),
    sel("shoe_style", "Shoe type", ["Sneakers", "Corporate / formal", "Loafers", "Sandals / Slippers", "Boots", "Other"], { required: true, when: { type: ["Shoes"] } }),
    sel("shoe_size", "Shoe size", MEN_SHOES, { when: { type: ["Shoes"] } }),
    sel("material", "Fabric", FABRICS, { when: { type: WEARABLE } }),
    sel("colour", "Colour", COLOURS),
    txt("brand", "Brand"),
  ],
  "womens-fashion": [
    sel("type", "Type", ["Clothing", "Native wear", "Shoes", "Bags", "Jewellery", "Watches", "Accessories"], req),
    sel("item", "Item", ["Dress / Gown", "Top / Blouse", "Skirt", "Trousers / Jeans", "Two-piece set", "Jumpsuit", "Jacket", "Nightwear / Lingerie", "Other"], { required: true, when: { type: ["Clothing"] } }),
    sel("native_style", "Style", ["Ankara", "Lace", "Aso-oke / Aso-ebi", "Iro & buba", "Kaftan / Bubu", "Other"], { required: true, when: { type: ["Native wear"] } }),
    sel("size", "Size", WOMEN_SIZES, { when: { type: WEARABLE } }),
    sel("shoe_style", "Shoe type", ["Heels", "Flats", "Sandals / Slippers", "Sneakers", "Wedges", "Boots", "Other"], { required: true, when: { type: ["Shoes"] } }),
    sel("shoe_size", "Shoe size", WOMEN_SHOES, { when: { type: ["Shoes"] } }),
    sel("bag_type", "Bag type", ["Handbag", "Tote", "Clutch", "Crossbody", "Backpack", "Travel bag"], { when: { type: ["Bags"] } }),
    sel("jewellery_material", "Made of", ["Gold", "Silver", "Gold-plated", "Stainless steel", "Beads", "Fashion jewellery"], { when: { type: ["Jewellery"] } }),
    sel("material", "Fabric", FABRICS, { when: { type: WEARABLE } }),
    sel("colour", "Colour", COLOURS),
    txt("brand", "Brand"),
  ],
  "hair-wigs": [
    sel("type", "Type", ["Wig", "Hair extensions / Bundles", "Hair products"], req),
    sel("hair_type", "Hair type", ["Human hair", "Synthetic", "Blend"], { when: { type: HAIR } }),
    sel("texture", "Texture", ["Straight", "Bone straight", "Body wave", "Deep wave", "Curly", "Kinky"], { when: { type: HAIR } }),
    sel("lace", "Lace", ["Frontal", "Closure", "Full lace", "No lace"], { when: { type: ["Wig"] } }),
    num("length_inches", "Length (inches)", { filterable: true, when: { type: HAIR } }),
    sel("colour", "Colour", ["Natural black", "Brown", "Blonde", "Burgundy", "Ombre", "Other"], { when: { type: HAIR } }),
  ],
  "beauty-personal-care": [
    sel("type", "Type", ["Skincare", "Makeup", "Fragrance", "Hair care", "Grooming", "Other"], req),
    txt("brand", "Brand"),
    sel("for", "For", ["Women", "Men", "Everyone"]),
  ],
  textbooks: [
    txt("author", "Author"),
    txt("edition", "Edition"),
    txt("course_code", "Course code (e.g. CSC 201)", { filterable: true }),
    txt("institution", "School / Institution", { filterable: true }),
    txt("isbn", "ISBN"),
    bool("marked", "Has notes or highlights", { filterable: false }),
  ],
  "novels-general-books": [
    txt("author", "Author"),
    sel("genre", "Genre", ["Fiction", "Non-fiction", "Christian / Religious", "Business & Finance", "Self-help", "Children", "Other"]),
    sel("format", "Format", ["Paperback", "Hardcover"]),
  ],
  "past-questions-study-materials": [
    txt("institution", "School / Exam (e.g. FUTA, JAMB, WAEC)", { required: true, filterable: true }),
    txt("course_code", "Course / Subject", { filterable: true }),
    txt("year", "Year(s)"),
  ],
  "hostel-essentials": [
    sel("type", "Type", ["Mattress", "Reading table / Chair", "Rechargeable lamp / Fan", "Cooking items", "Storage box", "Other"], req),
    sel("bed_size", "Size", ["Single (3.5ft)", "Double (4.5ft)"], { when: { type: ["Mattress"] } }),
  ],
  "baby-gear": [
    sel("type", "Type", ["Stroller", "Car seat", "Cot / Crib", "Walker", "Baby carrier", "Other"], req),
    txt("brand", "Brand"),
    sel("age_range", "Age", KID_AGES),
  ],
  "kids-clothing-toys": [
    sel("type", "Type", ["Clothing", "Shoes", "Toys", "School items"], req),
    sel("gender", "For", ["Boy", "Girl", "Any"], { when: { type: ["Clothing", "Shoes"] } }),
    sel("age_range", "Age", KID_AGES, req),
    sel("shoe_size", "Shoe size", sizeValues.kids_shoes, { when: { type: ["Shoes"] } }),
    sel("colour", "Colour", COLOURS, { when: { type: ["Clothing", "Shoes"] } }),
  ],
};

/* ------------------------------- conditions ------------------------------- */

export type ConditionOption = { value: string; label: string };

const STANDARD: ConditionOption[] = [
  { value: "brand_new", label: "Brand new" },
  { value: "foreign_used", label: "Foreign used" },
  { value: "nigerian_used", label: "Nigerian used" },
  { value: "refurbished", label: "Refurbished" },
  { value: "faulty", label: "Faulty / for parts" },
];
const WEAR: ConditionOption[] = [
  { value: "brand_new", label: "Brand new" },
  { value: "foreign_used", label: "Thrift / okrika" },
  { value: "nigerian_used", label: "Fairly used" },
];
const GOODS: ConditionOption[] = [
  { value: "brand_new", label: "Brand new" },
  { value: "foreign_used", label: "Foreign used" },
  { value: "nigerian_used", label: "Used" },
  { value: "faulty", label: "Needs repair" },
];
const BOOKS: ConditionOption[] = [
  { value: "brand_new", label: "New" },
  { value: "nigerian_used", label: "Used" },
];
const STUDENT: ConditionOption[] = [
  { value: "brand_new", label: "Brand new" },
  { value: "foreign_used", label: "Foreign used" },
  { value: "nigerian_used", label: "Used" },
];

// Food is only ever new.
const FOOD: ConditionOption[] = [{ value: "brand_new", label: "New / sealed" }];
const FRESH: ConditionOption[] = [{ value: "brand_new", label: "Fresh" }];

/** Sub-categories with their own condition list. Everything else uses the standard one. */
const BUILDING: ConditionOption[] = [
  { value: "brand_new", label: "Brand new" },
  { value: "nigerian_used", label: "Used / left over" },
];

const VEHICLE: ConditionOption[] = [
  { value: "brand_new", label: "Brand new" },
  { value: "foreign_used", label: "Tokunbo" },
  { value: "nigerian_used", label: "Nigerian used" },
  { value: "faulty", label: "Accidented / needs repair" },
];
const PART: ConditionOption[] = [
  { value: "brand_new", label: "New" },
  { value: "foreign_used", label: "Tokunbo" },
  { value: "nigerian_used", label: "Nigerian used" },
  { value: "refurbished", label: "Refurbished" },
];

// Property has no condition to choose; the form fills this in.
const PROPERTY: ConditionOption[] = [{ value: "nigerian_used", label: "Property" }];

const conditionsByCategory: Record<string, ConditionOption[]> = {
  "house-rent": PROPERTY,
  "house-sale": PROPERTY,
  "short-let": PROPERTY,
  "land": PROPERTY,
  "shop-office": PROPERTY,
  "roommate": PROPERTY,
  "cars": VEHICLE,
  "motorcycles": VEHICLE,
  "tricycles": VEHICLE,
  "buses-vans": VEHICLE,
  "trucks-trailers": VEHICLE,
  "machines": VEHICLE,
  "vehicle-parts": PART,
  "cement-blocks": BUILDING,
  "sand-stones": BUILDING,
  "iron-steel": BUILDING,
  "roofing-wood": BUILDING,
  "tiles-paint": BUILDING,
  "plumbing-electrical": BUILDING,
  "doors-windows": BUILDING,
  "rice-grains-flour": FOOD,
  "oils-spices-seasoning": FOOD,
  provisions: FOOD,
  "drinks-water": FOOD,
  "fresh-food": FRESH,
  "meat-fish-frozen": FRESH,
  "baby-food": FOOD,
  "household-supplies": FOOD,
  furniture: GOODS,
  "kitchenware-decor": GOODS,
  "mens-fashion": WEAR,
  "womens-fashion": WEAR,
  "hair-wigs": [
    { value: "brand_new", label: "Brand new" },
    { value: "nigerian_used", label: "Used" },
  ],
  "beauty-personal-care": [
    { value: "brand_new", label: "New / sealed" },
    { value: "nigerian_used", label: "Opened / used" },
  ],
  textbooks: BOOKS,
  "novels-general-books": BOOKS,
  "past-questions-study-materials": BOOKS,
  "hostel-essentials": STUDENT,
  "baby-gear": STUDENT,
  "kids-clothing-toys": WEAR,
};

/** The conditions a seller can pick for this sub-category, with this category's wording. */
export function conditionsFor(category: string): ConditionOption[] {
  return conditionsByCategory[category] ?? STANDARD;
}

/**
 * Conditions to offer in search filters: a sub-category's own list, or for a whole
 * top category every condition its sub-categories use (first wording wins).
 */
export function conditionsForAny(slug?: string): ConditionOption[] {
  if (!slug) return STANDARD;
  const root = rootCategories.find((c) => c.slug === slug);
  if (slug === "property" || isProperty(slug)) return [];
  if (!root) return conditionsFor(slug);
  const seen = new Map<string, ConditionOption>();
  for (const child of root.children) for (const c of conditionsFor(child.slug)) if (!seen.has(c.value)) seen.set(c.value, c);
  return STANDARD.filter((c) => seen.has(c.value)).map((c) => seen.get(c.value)!);
}

/** Details buyers can filter by in this sub-category, given the filters already chosen. */
export function filterFields(category: string | undefined, chosen: Record<string, string>): CategoryField[] {
  if (!category) return [];
  return (categoryFields[category] ?? []).filter((f) => f.filterable && fieldApplies(f, chosen));
}

/** Chip text for an active detail filter, e.g. "Shoe size: EU 43", "Screen size: From 40", "Smart TV". */
export function specFilterLabel(category: string | undefined, key: string, value: string): string {
  const field = (categoryFields[category ?? ""] ?? []).find((f) => f.key === key);
  const name = (field?.label ?? key).replace(/\s*\(.*\)$/, "");
  if (field?.type === "boolean") return name;
  const chart = chartFor(category, key);
  if (chart) return `${name}: ${sizeLabel(chart, value, "ng")}`;
  return `${name}: ${field?.type === "number" ? rangeLabel(value) : value}`;
}

/* -------------------------------- helpers --------------------------------- */

/** Does this detail apply, given the other answers? (Shoe size only when Type is Shoes.) */
export function fieldApplies(field: CategoryField, specs: Record<string, string>): boolean {
  if (!field.showWhen) return true;
  return Object.entries(field.showWhen).every(([key, values]) => values.includes(specs[key] ?? ""));
}

/** The details to show for this category right now. */
export function visibleFields(category: string, specs: Record<string, string>): CategoryField[] {
  return (categoryFields[category] ?? []).filter((f) => fieldApplies(f, specs));
}

/** Keep only answers for details that apply (drops a shoe size left over after switching to Clothing). */
export function cleanSpecs(category: string, specs: Record<string, string>): Record<string, string> {
  const keep = new Set(visibleFields(category, specs).map((f) => f.key));
  return Object.fromEntries(Object.entries(specs).filter(([k, v]) => keep.has(k) && v !== ""));
}
