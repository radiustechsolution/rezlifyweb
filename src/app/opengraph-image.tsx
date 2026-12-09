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
          <svg width="64" height="64" viewBox="0 0 48 48">
            <rect width="48" height="48" rx="13" fill="#054f31" />
            <path d="M48 17V35A13 13 0 0 1 35 48H17Z" fill="#3a8a60" />
            <path fill="#ffffff" fillRule="evenodd" d="M14 11H26.500A8.500 8.500 0 0 1 26.500 28H20V37H14ZM20 16.500V22.500H26.500A3 3 0 0 0 26.500 16.500Z" />
            <path fill="#ffffff" d="M22.500 28H29.500L36 37H29Z" />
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
