import { ImageResponse } from "next/og";
import { MARK_CENTER, MARK_MINT, MARK_WHITE } from "@/components/brand/mark-paths";

export const studioShareAlt = "Rezlify Studio: your website, books and shop in one place";
export const studioShareSize = { width: 1200, height: 630 };

const TOOLS = ["Website", "Books", "Galleries", "Orders"];

/** The picture shown when a Studio link is shared (WhatsApp, X, Facebook…). */
export function studioShareImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f6f7f6", color: "#0b0f0e", padding: "64px 72px" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 640 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <svg width="72" height="72" viewBox="0 0 1000 1000">
              <rect width="1000" height="1000" rx="210" fill="#0b0f0e" />
              <g transform={`translate(500 500) scale(1.12) translate(${-MARK_CENTER.x} ${-MARK_CENTER.y})`}>
                <path fill="#ffffff" fillRule="evenodd" d={MARK_WHITE} />
                <path fill="#1DCF9F" d={MARK_MINT} />
              </g>
            </svg>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 800, letterSpacing: -1 }}>
              rezlify<span style={{ color: "#054f31", marginLeft: 12 }}>studio</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 76, fontWeight: 800, letterSpacing: -3, lineHeight: 1.02 }}>Your website, books and shop.</div>
            <div style={{ marginTop: 22, fontSize: 30, color: "#2b312f", lineHeight: 1.35 }}>
              Build a website, turn a sermon into a book, share galleries and take orders. Free to start.
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#5f6763" }}>studio.rezlify.com</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 18, marginLeft: 56, flex: 1 }}>
          {TOOLS.map((t, i) => (
            <div
              key={t}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "22px 26px",
                borderRadius: 22,
                background: i === 1 ? "#0b0f0e" : "#ffffff",
                color: i === 1 ? "#ffffff" : "#0b0f0e",
                border: "2px solid #e3e6e4",
                fontSize: 32,
                fontWeight: 700,
              }}
            >
              <div style={{ width: 18, height: 18, borderRadius: 9, background: i === 1 ? "#22d3a0" : "#054f31" }} />
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    studioShareSize,
  );
}
