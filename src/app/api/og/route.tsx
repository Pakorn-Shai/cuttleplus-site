import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title") || "Ideorin Hub";
  const category = searchParams.get("category") || "";
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Ideorin Hub";

  return new ImageResponse(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "center",
        background: "linear-gradient(135deg, #F7F5F0 0%, #EFE8DC 60%, #E8DFD0 100%)",
        padding: "80px 100px",
        fontFamily: "Noto Sans Thai, Plus Jakarta Sans, sans-serif",
        position: "relative",
      }}
    >
      {/* Warm paper accent bar */}
      <div style={{ display: "flex", width: "100%", marginBottom: 36 }}>
        <div style={{ width: 92, height: 6, borderRadius: 3, background: "#F28C38" }} />
      </div>

      {/* Category badge */}
      {category && (
        <div
          style={{
            display: "flex",
            padding: "8px 20px",
            borderRadius: 999,
            background: "#FDEBD7",
            color: "#9A4A0A",
            fontSize: 24,
            fontWeight: 700,
            marginBottom: 28,
            border: "1px solid #F28C38",
          }}
        >
          {category}
        </div>
      )}

      {/* Title */}
      <div
        style={{
          display: "flex",
          fontSize: 62,
          fontWeight: 800,
          color: "#252525",
          lineHeight: 1.18,
          letterSpacing: "-0.03em",
          maxWidth: "1000px",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {title.length > 80 ? title.slice(0, 80) + "..." : title}
      </div>

      {/* Site name footer */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          bottom: 58,
          left: 100,
          alignItems: "center",
          gap: 14,
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: "#F28C38",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#FFFFFF",
            fontSize: 22,
            fontWeight: 800,
          }}
        >
          I
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ color: "#252525", fontSize: 26, fontWeight: 700 }}>{siteName}</span>
          <span style={{ color: "#6E6A63", fontSize: 18 }}>From Sketch to Reality</span>
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
    },
  );
}