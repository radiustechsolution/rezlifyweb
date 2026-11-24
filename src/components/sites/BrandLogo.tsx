"use client";

/* eslint-disable @next/next/no-img-element -- logos come from several hosts and must work on any domain */

import { useId, useState } from "react";
import { brandName, defaultMark, markFontStyle, markSvg, type SiteBrand } from "@/lib/brand-mark";
import { cn } from "@/lib/utils";

/**
 * The top-left of a webpage: the logo (a made icon, an uploaded picture or the business photo)
 * and the name beside it. The name always shows when there's no logo to show instead.
 */
export function BrandLogo({
  brand,
  shopName,
  shopPhoto,
  accent,
  size = 36,
  nameClass,
  photoRing,
  letterFallback = false,
}: {
  brand: SiteBrand;
  shopName: string;
  shopPhoto: string | null;
  accent: string;
  /** The logo's height in px. */
  size?: number;
  nameClass?: string;
  photoRing?: string;
  /** With no logo or photo, show their first letter on their colour (else just the name). */
  letterFallback?: boolean;
}) {
  const id = useId();
  const [failed, setFailed] = useState(false);
  const name = brandName(brand, shopName);

  let logo: React.ReactNode = null;
  if (brand.logoType === "mark") {
    logo = <span className="block shrink-0 [&>svg]:h-full [&>svg]:w-full" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: markSvg(brand.mark, accent, { id: id.replace(/:/g, "") }) }} />;
  } else if (brand.logoType === "upload" && brand.logoUrl && !failed) {
    logo = <img src={brand.logoUrl} alt={brand.showName ? "" : name} onError={() => setFailed(true)} referrerPolicy="no-referrer" className="w-auto max-w-[150px] shrink-0 object-contain @3xl:max-w-[200px]" style={{ height: size }} />;
  } else if (shopPhoto && !failed) {
    logo = <img src={shopPhoto} alt="" onError={() => setFailed(true)} referrerPolicy="no-referrer" className={cn("shrink-0 rounded-full object-cover", photoRing)} style={{ width: size, height: size }} />;
  } else if (letterFallback) {
    const mark = { ...defaultMark(name), text: name.trim().charAt(0).toUpperCase() || "R", shape: "circle" as const, scale: 52 };
    logo = <span className="block shrink-0 [&>svg]:h-full [&>svg]:w-full" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: markSvg(mark, accent, { id: id.replace(/:/g, "") }) }} />;
  }

  const showName = brand.showName || !logo;
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {logo}
      {showName ? (
        <span className={cn("min-w-0 truncate", nameClass)} style={brand.logoType === "mark" && brand.mark.kind === "text" && brand.mark.font !== "sans" ? markFontStyle(brand.mark.font) : undefined}>
          {name}
        </span>
      ) : (
        <span className="sr-only">{name}</span>
      )}
    </span>
  );
}
