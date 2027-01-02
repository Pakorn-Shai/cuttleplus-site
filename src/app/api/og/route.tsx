import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getSiteSettings } from "@/core/site/settings";

let cachedThaiFont: ArrayBuffer | null = null;

async function loadThaiFont(text: string): Promise<ArrayBuffer | null> {
  if (cachedThaiFont) return cachedThaiFont;
  try {
    const cssRes = await fetch(
      `https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@700&text=${encodeURIComponent(text.slice(0, 140))}`,
      {
        headers: {
          // Request TTF font format supported by Satori
          "User-Agent": "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
        },
        signal: AbortSignal.timeout(4_000),
      },
    );
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const fontUrlMatch = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"]truetype['"]\)/i) ?? css.match(/src:\s*url\(([^)]+)\)/i);
    if (!fontUrlMatch?.[1]) return null;
    const fontRes = await fetch(fontUrlMatch[1], { signal: AbortSignal.timeout(4_000) });
    if (!fontRes.ok) return null;
    const buffer = await fontRes.arrayBuffer();
    // Only cache the full font if we fetched without subset; for subsetted fonts return directly
    return buffer;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawTitle = (searchParams.get("title") || "Ideorin Hub").trim();
  const rawCategory = (searchParams.get("category") || "").trim();
  const title = rawTitle.length > 80 ? `${rawTitle.slice(0, 80)}...` : rawTitle;
  const category = rawCategory.length > 40 ? `${rawCategory.slice(0, 40)}...` : rawCategory;

  let siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Ideorin Hub";
  try {
    const settings = await getSiteSettings();
    if (settings.siteName) siteName = settings.siteName;
  } catch {
    // Keep fallback siteName
  }

  const fontSample = `${title}${category}${siteName}From Sketch to RealityI`;
  const thaiFontData = await loadThaiFont(fontSample);
  if (thaiFontData && !cachedThaiFont && fontSample.length === 0) {
    cachedThaiFont = thaiFontData;
  }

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
        fontFamily: thaiFontData ? '"Noto Sans Thai", sans-serif' : "sans-serif",
        position: "relative",
      }}
    >
      {/* Warm paper accent bar */}
      <div style={{ display: "flex", width: "100%", marginBottom: 36 }}>
        <div style={{ width: 92, height: 6, borderRadius: 3, background: "#C45508" }} />
      </div>

      {/* Category badge */}
      {category && (
        <div
          style={{
            display: "flex",
            padding: "8px 20px",
            borderRadius: 999,
            background: "#FDEBD7",
            color: "#8E3C04",
            fontSize: 24,
            fontWeight: 700,
            marginBottom: 28,
            border: "1px solid #C45508",
          }}
        >
          {category}
        </div>
      )}

      {/* Title */}
      <div
        style={{
          display: "flex",
          fontSize: 60,
          fontWeight: 700,
          color: "#22201D",
          lineHeight: 1.2,
          letterSpacing: "-0.02em",
          maxWidth: "1000px",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {title}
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
            background: "#C45508",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#FFFFFF",
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          {siteName.slice(0, 1).toUpperCase()}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ color: "#22201D", fontSize: 26, fontWeight: 700 }}>{siteName}</span>
          <span style={{ color: "#5D5952", fontSize: 18 }}>From Sketch to Reality</span>
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      ...(thaiFontData
        ? {
            fonts: [
              {
                name: "Noto Sans Thai",
                data: thaiFontData,
                weight: 700,
                style: "normal",
              },
            ],
          }
        : {}),
    },
  );
}