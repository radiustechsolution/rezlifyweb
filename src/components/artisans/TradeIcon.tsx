import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Each group's soft colour (tile background) and deep colour (the icon), so groups are easy to tell apart. */
export const groupLook: Record<string, { bg: string; fg: string }> = {
  "home-building": { bg: "#FBEADF", fg: "#B0521C" },
  vehicles: { bg: "#E4EDF8", fg: "#2C5A8C" },
  "phones-appliances": { bg: "#E2F1F2", fg: "#21707C" },
  fashion: { bg: "#FBE7EC", fg: "#A23756" },
  beauty: { bg: "#F1E7F7", fg: "#7E3F98" },
  "home-care": { bg: "#E5F2E8", fg: "#2D7444" },
  "events-food": { bg: "#FFF2D2", fg: "#8A6400" },
  // Professionals
  "design-creative": { bg: "#E8E7FB", fg: "#4B44B8" },
  tech: { bg: "#E6EAF0", fg: "#334155" },
  business: { bg: "#DFF2EC", fg: "#0F766E" },
  "legal-compliance": { bg: "#F4EEE4", fg: "#7A5230" },
  writing: { bg: "#EEF4DD", fg: "#4D6B12" },
  learning: { bg: "#FDE8E6", fg: "#B4342A" },
};

const fallbackLook = { bg: "#F1F0EC", fg: "#2B2B2B" };

/** Simple line drawings, one per trade (24×24, stroked). */
const paths: Record<string, ReactNode> = {
  // Home repairs and building
  electrician: <path d="M13 2 5 14h6l-1 8 8-12h-6l1-8Z" />,
  plumber: <path d="M4 9h7a3 3 0 0 1 3 3v8M14 20h4M4 6v6M11 9V5h4" />,
  carpenter: (
    <>
      <path d="m15 4 5 5-2.5 2.5-5-5z" />
      <path d="m12.5 6.5-8.5 8.5a2.1 2.1 0 0 0 3 3l8.5-8.5" />
    </>
  ),
  mason: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="1.5" />
      <path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 9.7v4.6M9 14.3V19" />
    </>
  ),
  painter: (
    <>
      <rect x="4" y="3.5" width="13" height="5" rx="1.5" />
      <path d="M17 6h2.5v5H11v3" />
      <rect x="9.5" y="14" width="3" height="7" rx="1" />
    </>
  ),
  tiler: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </>
  ),
  "pop-installer": (
    <>
      <path d="M3 5h18M5 5v3h14V5M12 8v4" />
      <path d="M9 15a3 3 0 0 1 6 0Z" />
      <path d="M12 18v2" />
    </>
  ),
  welder: (
    <>
      <path d="M5 19 15 9" />
      <circle cx="16.5" cy="7.5" r="1.5" />
      <path d="m14 4 1-2M19 9l2-1M18.5 4.5 20 3" />
    </>
  ),
  "aluminium-glass": (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1.5" />
      <path d="M12 3v18M4 12h16M7 7.5l2-2M15 16.5l2-2" />
    </>
  ),
  "solar-inverter": (
    <>
      <circle cx="7" cy="7" r="2.5" />
      <path d="M7 2v1.5M2 7h1.5M3.5 3.5l1 1" />
      <path d="M10 12h11l-2 8H8z" />
      <path d="M9 16h11M14.5 12l-1 8" />
    </>
  ),
  "ac-fridge": (
    <>
      <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
      <path d="m9.5 4.5 2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2" />
    </>
  ),

  // Vehicles
  "auto-mechanic": (
    <>
      <path d="M3 14l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5v4H3z" />
      <circle cx="7.5" cy="18" r="1.5" />
      <circle cx="16.5" cy="18" r="1.5" />
      <path d="M3 14h18" />
    </>
  ),
  "auto-electrician": (
    <>
      <rect x="3" y="7" width="18" height="12" rx="2" />
      <path d="M7 7V5h3v2M14 7V5h3v2M7 13h3M15.5 11.5v3M14 13h3" />
    </>
  ),
  "panel-beater": (
    <>
      <path d="M4 18V8l4-3h12v13z" />
      <path d="M4 11h16M10.5 14.5l1.5 1.5 1.5-1.5" />
    </>
  ),
  vulcanizer: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 3.5v5M12 15.5v5M3.5 12h5M15.5 12h5" />
    </>
  ),
  "motorcycle-mechanic": (
    <>
      <circle cx="5.5" cy="16.5" r="3" />
      <circle cx="18.5" cy="16.5" r="3" />
      <path d="M5.5 16.5 9 10h5l4.5 6.5M14 10l-1.5-3H10M9 10l3 6.5" />
    </>
  ),
  "car-wash": (
    <>
      <path d="M12 3s-5 6-5 9.5a5 5 0 0 0 10 0C17 9 12 3 12 3z" />
      <path d="M10 13a2 2 0 0 0 2 2" />
    </>
  ),

  // Phones and appliances
  "phone-repair": (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2" />
      <path d="M11 18.5h2" />
    </>
  ),
  "laptop-repair": (
    <>
      <rect x="5" y="5" width="14" height="10" rx="1.5" />
      <path d="M3 19h18l-2-4H5z" />
    </>
  ),
  "appliance-repair": (
    <>
      <rect x="3" y="5" width="18" height="12" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </>
  ),
  "generator-repair": (
    <>
      <rect x="3" y="7" width="18" height="11" rx="2" />
      <path d="M6 18v2M18 18v2M13 9.5l-2.5 3.5h3L11 16.5" />
    </>
  ),

  // Fashion
  tailor: (
    <>
      <path d="M17 3 7 21" />
      <circle cx="17.5" cy="4.5" r="1" />
      <path d="M4 12c3-3 6 3 9 0s6 3 7 0" />
    </>
  ),
  shoemaker: (
    <>
      <path d="M3 17V9l4 1 3 3 9 1.5a2 2 0 0 1 2 2V18H3z" />
      <path d="M3 15h18" />
    </>
  ),
  "gele-beads": (
    <>
      <path d="M5 4c0 7 3 11 7 11s7-4 7-11" />
      <circle cx="12" cy="18" r="2.5" />
      <circle cx="7.5" cy="12" r="1" />
      <circle cx="16.5" cy="12" r="1" />
    </>
  ),

  // Beauty and grooming
  barber: (
    <>
      <circle cx="6" cy="7" r="2.5" />
      <circle cx="6" cy="17" r="2.5" />
      <path d="M8.2 8.3 20 16M8.2 15.7 20 8" />
    </>
  ),
  hairstylist: <path d="M5 4h14v4H5zM7 8v12M10 8v12M13 8v12M16 8v12" />,
  "makeup-artist": <path d="M9 21h6v-8H9zM10 13V8l2-5 2 5v5" />,
  "nail-technician": (
    <>
      <path d="M9 10h6v10a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z" />
      <path d="M10.5 10V3.5h3V10" />
    </>
  ),
  "lash-technician": (
    <>
      <path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M7 5 6 3M12 4.5V2.5M17 5l1-2" />
    </>
  ),

  // Home care
  cleaner: (
    <>
      <path d="M14 3 9 13M6 13h8l-1 8H5z" />
      <path d="M8 17h3" />
    </>
  ),
  fumigation: (
    <>
      <rect x="7" y="9" width="7" height="12" rx="1.5" />
      <path d="M8.5 9V6h4v3M12.5 6h3l1-2M18 9h1.5M18 6.5h1.5M18 11.5h1.5" />
    </>
  ),
  laundry: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <circle cx="12" cy="13" r="4.5" />
      <path d="M7 6.5h2" />
    </>
  ),
  gardener: (
    <>
      <path d="M12 21v-8" />
      <path d="M12 13C12 8 8 5 4 5c0 5 3 8 8 8zM12 11c0-4 3-7 8-7 0 4-3 7-8 7z" />
    </>
  ),

  // Events and food
  "event-planner": (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
      <path d="M8 3.5v4M16 3.5v4M4 10h16M9 15l2 2 4-4" />
    </>
  ),
  "event-decorator": (
    <>
      <path d="M12 3a5 5 0 0 1 5 5c0 3.5-3 6.5-5 6.5S7 11.5 7 8a5 5 0 0 1 5-5z" />
      <path d="M12 14.5 11 16h2zM12 16c0 2-2 3-1 5" />
    </>
  ),
  caterer: (
    <>
      <path d="M3 17h18M5 17a7 7 0 0 1 14 0" />
      <path d="M12 10V8.5M10.5 8.5h3M4 20h16" />
    </>
  ),
  "private-chef": (
    <>
      <path d="M7 14a4 4 0 1 1 1.5-7.7A4 4 0 0 1 16 6a4 4 0 1 1 1 8z" />
      <path d="M7 14v6h10v-6M7 17h10" />
    </>
  ),
  baker: (
    <>
      <path d="M4 20h16v-7H4z" />
      <path d="M4 16c2 1 3-1 4 0s2 1 4 0 3 1 4 0 3-1 4 0" />
      <path d="M8 13v-3M12 13v-3M16 13v-3" />
    </>
  ),

  // Groups (for the group shortcuts)
  "group:home-building": (
    <>
      <path d="M4 11 12 4l8 7v9H4z" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
};

const proPaths: Record<string, ReactNode> = {
  // Design and creative
  "graphic-designer": (
    <>
      <path d="M12 3l7 7-7 11-7-11z" />
      <circle cx="12" cy="11" r="2" />
      <path d="M12 3v6" />
    </>
  ),
  "ui-ux-designer": (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M9 7h6M9 11h6M9 15h3" />
    </>
  ),
  "video-editor": (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m10 9 5 3-5 3z" />
    </>
  ),
  animator: (
    <>
      <circle cx="9" cy="12" r="4" />
      <path d="M15 8h5M15 12h6M15 16h5" />
    </>
  ),
  photographer: (
    <>
      <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  videographer: (
    <>
      <rect x="3" y="7" width="12" height="10" rx="2" />
      <path d="m15 11 6-3v8l-6-3" />
    </>
  ),
  "ai-video-creator": (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="m16 10.5 5-2.5v8l-5-2.5" />
      <path d="M9.5 9.5 10.3 11.7 12.5 12.5 10.3 13.3 9.5 15.5 8.7 13.3 6.5 12.5 8.7 11.7z" />
    </>
  ),
  "ai-content-creator": (
    <>
      <rect x="3" y="4" width="15" height="15" rx="2.5" />
      <path d="m3 15 4.5-4.5L13 16" />
      <circle cx="12.5" cy="8.5" r="1.5" />
      <path d="M19 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </>
  ),
  // Tech and IT
  "web-developer": (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 8h18M10 12l-2 2 2 2M14 12l2 2-2 2" />
    </>
  ),
  "app-developer": (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="m10.5 10-1.5 1.5 1.5 1.5M13.5 10l1.5 1.5-1.5 1.5M11 18h2" />
    </>
  ),
  "it-support": (
    <>
      <path d="M3.5 9a12 12 0 0 1 17 0M6.5 12.5a7.5 7.5 0 0 1 11 0M9.5 16a3 3 0 0 1 5 0" />
      <circle cx="12" cy="19" r="1" />
    </>
  ),
  "data-analyst": <path d="M4 20h16M7 16v-4M12 16V7M17 16v-7" />,
  cybersecurity: (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
      <rect x="9.5" y="11" width="5" height="4" rx="1" />
      <path d="M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11" />
    </>
  ),
  // Business and marketing
  "hr-consultant": (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19c.8-3.3 3-5 5.5-5s4.7 1.7 5.5 5" />
      <circle cx="17" cy="9" r="2.3" />
      <path d="M16 14c2.3 0 4 1.4 4.6 4" />
    </>
  ),
  accountant: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 7h8M8 11h1M12 11h0M16 11h0M8 14.5h0M12 14.5h0M16 14.5h0M8 18h0M12 18h4" />
    </>
  ),
  "tax-consultant": (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
      <path d="m9.5 14 5-5" />
      <circle cx="9.7" cy="9.2" r=".9" />
      <circle cx="14.3" cy="13.8" r=".9" />
    </>
  ),
  "business-plan-writer": (
    <>
      <path d="M7 3h7l4 4v14H7z" />
      <path d="M14 3v4h4M10 17v-2M12.5 17v-4M15 17v-6" />
    </>
  ),
  "digital-marketer": (
    <>
      <path d="M4 10v4h3l7 4V6L7 10z" />
      <path d="M17.5 9.5a3.5 3.5 0 0 1 0 5" />
    </>
  ),
  "social-media-manager": (
    <>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A2.5 2.5 0 0 1 4 14.5z" />
      <path d="M12 13.5s-3-1.8-3-4a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 2.2-3 4-3 4z" />
    </>
  ),
  // Legal and compliance
  "compliance-consultant": (
    <>
      <rect x="6" y="4.5" width="12" height="16" rx="2" />
      <path d="M9.5 4.5V3h5v1.5M9 12.5l2 2 4-4" />
    </>
  ),
  "cac-agent": <path d="M4 20h16M5 20V9l7-5 7 5v11M9 20v-6h6v6" />,
  "scuml-agent": (
    <>
      <rect x="4" y="4" width="16" height="13" rx="2" />
      <circle cx="12" cy="10" r="2.6" />
      <path d="m10 13-1 7 3-1.6 3 1.6-1-7" />
    </>
  ),
  "trademark-agent": (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M7.5 9.5h4M9.5 9.5v5.5M13 15V9.5l2 3 2-3V15" />
    </>
  ),
  "nafdac-agent": (
    <>
      <path d="M8 3h8M9 3v5L4.5 17.5A2.3 2.3 0 0 0 6.6 21h10.8a2.3 2.3 0 0 0 2.1-3.5L15 8V3" />
      <path d="M7 14h10" />
    </>
  ),
  "company-secretary": (
    <>
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
      <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 8h6M9 11.5h4" />
    </>
  ),
  // Writing and translation
  copywriter: (
    <>
      <path d="M15.5 4.5l4 4L9 19l-5 1 1-5z" />
      <path d="M13.5 6.5l4 4" />
    </>
  ),
  "cv-writer": (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <circle cx="12" cy="9" r="2.3" />
      <path d="M8.5 15.5c.6-1.8 1.9-2.7 3.5-2.7s2.9.9 3.5 2.7M9 18.5h6" />
    </>
  ),
  translator: (
    <>
      <path d="M3 5h9M7.5 3v2M5 5c.5 3 2.5 5.5 6 7M10 5c-.8 3.2-2.8 6-6 7.5" />
      <path d="m13 20 3.5-9 3.5 9M14.2 17h4.6" />
    </>
  ),
  // Lessons and tutoring
  "home-tutor": <path d="M3 6c3-1.5 6-1.5 9 0v13c-3-1.5-6-1.5-9 0zM21 6c-3-1.5-6-1.5-9 0v13c3-1.5 6-1.5 9 0z" />,
  "music-teacher": (
    <>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="17.5" cy="16" r="2.5" />
    </>
  ),
  "coding-teacher": (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m7 10 3 2-3 2M12 15h5" />
    </>
  ),
};

const groupIcon: Record<string, string> = {
  "home-building": "group:home-building",
  vehicles: "auto-mechanic",
  "phones-appliances": "phone-repair",
  fashion: "tailor",
  beauty: "barber",
  "home-care": "cleaner",
  "events-food": "event-decorator",
  "design-creative": "graphic-designer",
  tech: "web-developer",
  business: "hr-consultant",
  "legal-compliance": "compliance-consultant",
  writing: "copywriter",
  learning: "home-tutor",
};

/** A trade's icon on its group's soft colour. Pass `group` to show a group's icon instead. */
export function TradeIcon({
  trade,
  group,
  size = "md",
  className,
}: {
  trade?: string;
  group: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const look = groupLook[group] ?? fallbackLook;
  const key = trade ?? groupIcon[group] ?? "";
  const box = size === "lg" ? "h-14 w-14 rounded-[18px]" : size === "md" ? "h-11 w-11 rounded-[14px]" : "h-8 w-8 rounded-[10px]";
  const icon = size === "lg" ? "h-7 w-7" : size === "md" ? "h-[22px] w-[22px]" : "h-4 w-4";

  return (
    <span className={cn("flex shrink-0 items-center justify-center", box, className)} style={{ backgroundColor: look.bg, color: look.fg }}>
      <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {paths[key] ?? proPaths[key]}
      </svg>
    </span>
  );
}
