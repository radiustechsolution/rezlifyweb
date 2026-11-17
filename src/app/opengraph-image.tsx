import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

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
          <svg width="64" height="64" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="7.5" fill="#054f31" />
            <g transform="translate(16 16.6) scale(0.8) translate(-15.2 -15.5)">
              <circle cx="17.6" cy="7" r="3.6" fill="#f5b52e" />
              <circle cx="17.6" cy="7" r="2.1" fill="none" stroke="#c98a0e" strokeWidth="1.1" />
              <path d="M3.5 6.5h3.2l2.7 12.3a2 2 0 0 0 1.96 1.57h10.4a2 2 0 0 0 1.94-1.5L26.8 11H8" fill="none" stroke="#ffffff" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="12.6" cy="25.4" r="2.4" fill="#ffffff" />
              <circle cx="22.2" cy="25.4" r="2.4" fill="#ffffff" />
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
