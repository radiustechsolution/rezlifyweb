/**
 * Shoe and dress sizes in the systems people use in Nigeria.
 * Each ad stores one value (shoes: the plain number used in Nigeria, which is the EU scale;
 * dresses: the UK number). Sellers and buyers each pick how sizes are shown to them.
 * Brands vary a little, so conversions are a guide. Mirrors the Laravel App\Support\SizeChart.
 */

export type SizeChart = "men_shoes" | "women_shoes" | "kids_shoes" | "women_clothing";
export type SizeSystem = "ng" | "uk" | "us" | "eu";

/** stored value -> [uk, us] */
const MEN_SHOES: Record<string, [string, string]> = {
  "39": ["6", "7"], "40": ["6.5", "7.5"], "41": ["7.5", "8.5"], "42": ["8", "9"], "43": ["9", "10"],
  "44": ["9.5", "10.5"], "45": ["10.5", "11.5"], "46": ["11", "12"], "47+": ["12+", "13+"],
};
const WOMEN_SHOES: Record<string, [string, string]> = {
  "35": ["2.5", "5"], "36": ["3.5", "6"], "37": ["4", "6.5"], "38": ["5", "7.5"], "39": ["6", "8.5"],
  "40": ["6.5", "9"], "41": ["7.5", "10"], "42": ["8", "10.5"], "43+": ["9+", "11.5+"],
};
const KIDS_SHOES: Record<string, [string, string]> = {
  "20": ["4", "4.5"], "21": ["5", "5.5"], "22": ["5.5", "6"], "23": ["6", "7"], "24": ["7", "8"],
  "25": ["8", "9"], "26": ["8.5", "9.5"], "27": ["9", "10"], "28": ["10", "11"], "29": ["11", "12"],
  "30": ["11.5", "12.5"], "31": ["12.5", "13"], "32": ["13", "1Y"], "33": ["1", "2Y"], "34": ["2", "3Y"],
  "35": ["2.5", "3.5Y"], "36": ["3.5", "4.5Y"], "37": ["4", "5Y"], "38": ["5", "6Y"],
};
/** stored UK dress size -> [us, eu, letter] */
const WOMEN_CLOTHING: Record<string, [string, string, string]> = {
  "6": ["2", "34", "XS"], "8": ["4", "36", "S"], "10": ["6", "38", "M"], "12": ["8", "40", "L"],
  "14": ["10", "42", "XL"], "16": ["12", "44", "XXL"], "18": ["14", "46", "3XL"], "20": ["16", "48", "4XL"],
  "22+": ["18+", "50+", "5XL+"],
};

export const sizeValues: Record<SizeChart, string[]> = {
  men_shoes: Object.keys(MEN_SHOES),
  women_shoes: Object.keys(WOMEN_SHOES),
  kids_shoes: Object.keys(KIDS_SHOES),
  women_clothing: Object.keys(WOMEN_CLOTHING),
};

/** Which chart a category detail uses, if any. */
export function chartFor(category: string | undefined, key: string): SizeChart | null {
  switch (`${category}.${key}`) {
    case "mens-fashion.shoe_size":
      return "men_shoes";
    case "womens-fashion.shoe_size":
      return "women_shoes";
    case "kids-clothing-toys.shoe_size":
      return "kids_shoes";
    case "womens-fashion.size":
      return "women_clothing";
    default:
      return null;
  }
}

export type SizeKind = "shoes" | "clothing";
export const kindOf = (chart: SizeChart): SizeKind => (chart === "women_clothing" ? "clothing" : "shoes");

/** The systems to offer for a chart, Nigerian first. */
export function systemsFor(chart: SizeChart): { id: SizeSystem; label: string }[] {
  return kindOf(chart) === "shoes"
    ? [
        { id: "ng", label: "Nigeria" },
        { id: "uk", label: "UK" },
        { id: "us", label: "US" },
      ]
    : [
        { id: "ng", label: "Nigeria" },
        { id: "us", label: "US" },
        { id: "eu", label: "EU" },
      ];
}

/** One size as someone using `system` would write it, e.g. "43", "UK 9", "US 10", "12 (L)". */
export function sizeLabel(chart: SizeChart, value: string, system: SizeSystem): string {
  if (chart === "women_clothing") {
    const row = WOMEN_CLOTHING[value];
    if (!row) return value;
    if (system === "us") return `US ${row[0]} (${row[2]})`;
    if (system === "eu") return `EU ${row[1]} (${row[2]})`;
    return `${value} (${row[2]})`;
  }
  const row = (chart === "men_shoes" ? MEN_SHOES : chart === "women_shoes" ? WOMEN_SHOES : KIDS_SHOES)[value];
  if (!row) return value;
  if (system === "uk") return `UK ${row[0]}`;
  if (system === "us") return `US ${row[1]}`;
  return value;
}
