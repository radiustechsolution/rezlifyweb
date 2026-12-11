import { ImageResponse } from "next/og";
import { site } from "@/lib/site";
import { MARK_CENTER, MARK_MINT, MARK_WHITE } from "@/components/brand/mark-paths";

/** The share picture for pages that don't have their own (home, help pages…). */
export const alt = `${site.name}: ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #ffffff 0%, #eaf4ee 60%, #cfe6d8 100%)",
          color: "#0b0f0e",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="72" height="72" viewBox="0 0 1000 1000">
            <defs>
              <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#0B5F3E" />
                <stop offset="1" stopColor="#110F10" />
              </linearGradient>
            </defs>
            <rect width="1000" height="1000" rx="210" fill="url(#g)" />
            <g transform={`translate(500 500) scale(1.12) translate(${-MARK_CENTER.x} ${-MARK_CENTER.y})`}>
              <path fill="#ffffff" fillRule="evenodd" d={MARK_WHITE} />
              <path fill="#1DCF9F" d={MARK_MINT} />
            </g>
          </svg>
          <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: -1 }}>{site.wordmark}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 800, letterSpacing: -4, lineHeight: 1 }}>
            {site.headline.lead}&nbsp;<span style={{ color: "#054f31" }}>{site.headline.accent}</span>
          </div>
          <div style={{ marginTop: 24, fontSize: 32, color: "#2b312f", maxWidth: 900, lineHeight: 1.35 }}>
            Phones, laptops, books, generators and more across Nigeria. Verified sellers, and your money is held until you confirm.
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 28, color: "#5f6763" }}>{site.domain}</div>
      </div>
    ),
    size,
  );
}
