import { ImageResponse } from "next/og";

export const alt = "Epicsem — SEO ve AI görünürlük aracı";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Sitenin varsayılan paylaşım görseli (sayfa kendi görselini vermezse). */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#ffffff", color: "#0d121c" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: "#5b3df5", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 800 }}>E</div>
          <div style={{ fontSize: 40, fontWeight: 800 }}>Epicsem</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.1 }}>Google ve AI cevaplarında görünürlüğünü ölç</div>
          <div style={{ fontSize: 32, color: "#535862" }}>Sıra takibi, site denetimi, ChatGPT · Gemini · AI Overviews takibi</div>
        </div>
        <div style={{ display: "flex", height: 10, width: 220, borderRadius: 5, background: "#5b3df5" }} />
      </div>
    ),
    size
  );
}
