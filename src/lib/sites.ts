/**
 * Business webpages (name.rezlify.com): types and calls for the builder.
 * The page's content (products, services, portfolio, reviews…) comes from the business page.
 */

export type SiteSection = "about" | "products" | "services" | "packages" | "portfolio" | "lawyer" | "reviews" | "contact";
export type SocialKey = "instagram" | "tiktok" | "facebook" | "x" | "youtube" | "linkedin";

export type SiteContent = {
  theme: { color: string; mode: "light" | "dark"; layout: "classic" | "bold" | "minimal"; accent?: string };
  headline: string | null;
  about: string | null;
  heroPhotoId: number | null;
  heroPhotoUrl?: string | null;
  sections: { key: SiteSection; on: boolean }[];
  contact: { whatsapp: string | null; phone: string | null; email: string | null; hours: string | null; showAddress: boolean };
  socials: Record<SocialKey, string | null>;
  seo: { title: string | null; description: string | null };
};

export type SiteState =
  | "draft"
  | "in_review"
  | "changes_needed"
  | "approved_awaiting_payment"
  | "live"
  | "live_changes_in_review"
  | "expired"
  | "suspended";

export type SiteOptions = {
  colors: { key: string; hex: string }[];
  modes: ("light" | "dark")[];
  layouts: ("classic" | "bold" | "minimal")[];
  sections: SiteSection[];
  socials: SocialKey[];
  photos: { id: number; url: string | null }[];
  nameRules: { min: number; max: number; holdHours: number };
  domain: string;
};

export type MySite = {
  id: string;
  state: SiteState;
  name: string | null;
  url: string | null;
  nameHeldUntil: string | null;
  requestedName: string | null;
  previousName: string | null;
  draft: SiteContent;
  published: SiteContent | null;
  hasUnsubmittedChanges: boolean;
  review: { status: "none" | "in_review" | "rejected"; note: string | null; submittedAt: string | null; reviewedAt: string | null };
  live: boolean;
  publishedAt: string | null;
  paidUntil: string | null;
  suspended: { reason: string | null } | null;
  payment: {
    feeNaira: number;
    periodMonths: number;
    reference: string;
    bank: { name: string; accountNumber: string; accountName: string } | null;
    canPay: boolean;
    pending: { requestedAt: string; payerName: string | null; amountNaira: number } | null;
    lastDeclined: { reason: string | null } | null;
  };
  options: SiteOptions;
};

export type MySiteResponse = {
  data: MySite | null;
  options: SiteOptions;
  open: boolean;
  price: { feeNaira: number; periodMonths: number };
};

/** The public page (GET /api/sites/{name}). */
export type SitePublic = {
  name: string;
  mode: "live" | "preview";
  isLive: boolean;
  content: SiteContent;
  shop: {
    slug: string;
    name: string;
    kind: string;
    logoUrl: string | null;
    place: string;
    address: string | null;
    isVerified: boolean;
    isBusinessVerified: boolean;
  };
  rezlifyUrl: string;
};

export const sectionLabel: Record<SiteSection, string> = {
  about: "About",
  products: "Products",
  services: "Services",
  packages: "Packages",
  portfolio: "Portfolio",
  lawyer: "Practice",
  reviews: "Reviews",
  contact: "Contact",
};

export const socialLabel: Record<SocialKey, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  x: "X (Twitter)",
  youtube: "YouTube",
  linkedin: "LinkedIn",
};

export class SiteError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { Accept: "application/json", "Content-Type": "application/json", ...init?.headers }, cache: "no-store" });
  } catch {
    throw new SiteError("No internet connection. Please check and try again.", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    throw new SiteError(Object.values(errors)[0]?.[0] ?? body?.message ?? "Something went wrong. Please try again.", res.status, errors);
  }
  return body as T;
}

type Saved = { data: MySite; message: string };

export const fetchMySite = () => call<MySiteResponse>("/api/me/site");
export const startSite = (name: string) => call<Saved>("/api/me/site", { method: "POST", body: JSON.stringify({ name }) });
export const saveSite = (draft: Partial<SiteContent>) => call<Saved>("/api/me/site", { method: "PUT", body: JSON.stringify(draft) });
export const renameSite = (name: string) => call<Saved>("/api/me/site/name", { method: "PATCH", body: JSON.stringify({ name }) });
export const submitSite = () => call<Saved>("/api/me/site/submit", { method: "POST", body: "{}" });
export const sitePreviewLink = () => call<{ url: string; expiresAt: string; message: string }>("/api/me/site/preview-link", { method: "POST", body: "{}" });
export const paySite = (body: { payer_name?: string; note?: string }) => call<Saved>("/api/me/site/payment", { method: "POST", body: JSON.stringify(body) });
export const checkSiteName = (name: string) =>
  call<{ name: string; available: boolean; reason: string | null }>(`/api/sites/name-check?name=${encodeURIComponent(name)}`);

/** What the owner sees about where their page is. */
export const stateLabel: Record<SiteState, { text: string; tone: "wait" | "good" | "off" }> = {
  draft: { text: "Draft", tone: "off" },
  in_review: { text: "Being reviewed", tone: "wait" },
  changes_needed: { text: "Changes needed", tone: "wait" },
  approved_awaiting_payment: { text: "Approved, pay to go live", tone: "wait" },
  live: { text: "Live", tone: "good" },
  live_changes_in_review: { text: "Live, changes being reviewed", tone: "good" },
  expired: { text: "Offline, renew to go live", tone: "off" },
  suspended: { text: "Suspended", tone: "off" },
};
