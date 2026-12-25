"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CustomThemeConfig } from "@/core/themes/contracts";

function resolvePageSlug(pathname: string): string {
  if (pathname === "/") return "home";
  if (pathname === "/knowledge") return "knowledge";
  if (pathname.startsWith("/knowledge/")) return "article";
  if (pathname.startsWith("/learning")) return "learning";
  if (pathname.startsWith("/tools")) return "tools";
  if (pathname.startsWith("/portfolio") || pathname.startsWith("/resume") || pathname.startsWith("/contact")) return "portfolio";
  if (pathname.startsWith("/series")) return "series";
  if (pathname.startsWith("/categories")) return "categories";
  return "page";
}

function isSafeClientCssUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("..")) {
    return /^\/[a-zA-Z0-9/_\-.?=&%]+$/.test(trimmed);
  }
  try {
    return new URL(trimmed).protocol === "https:";
  } catch {
    return false;
  }
}

export function PublicThemeRuntime({
  initialConfig,
}: {
  initialConfig: CustomThemeConfig;
}) {
  const pathname = usePathname();
  const [previewOverride, setPreviewOverride] = useState<CustomThemeConfig | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const liveConfig = previewOverride ?? initialConfig;

  // Apply data-page and live theme CSS variables onto .public-theme
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".public-theme");
    if (!root) return;
    root.dataset.page = resolvePageSlug(pathname);
    root.dataset.themeId = liveConfig.id;
    root.dataset.motion = liveConfig.tokens.motionPreset ?? "rich";

    const t = liveConfig.tokens;
    const varMap: Record<string, string> = {
      "--color-background": t.surface,
      "--color-paper": t.surface2,
      "--color-accent": t.accent,
      "--color-text": t.ink,
      "--color-secondary": t.muted,
      "--surface": t.surface,
      "--surface-2": t.surface2,
      "--surface-soft": t.surfaceSoft,
      "--ink": t.ink,
      "--muted": t.muted,
      "--line": t.line,
      "--accent": t.accent,
      "--accent-soft": t.accentSoft,
      "--display-font": t.displayFont,
      "--body-font": t.bodyFont,
      "--content-width": t.contentWidth,
      "--radius": t.radius,
    };
    for (const [key, val] of Object.entries(varMap)) {
      root.style.setProperty(key, val);
    }
  }, [pathname, liveConfig]);

  // Listen for live Theme Studio preview messages when rendered inside same-origin iframe
  useEffect(() => {
    if (window.self === window.top) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const payload = event.data as { type?: string; config?: CustomThemeConfig } | null;
      if (payload?.type === "IDEORIN_THEME_PREVIEW" && payload.config?.tokens) {
        setPreviewOverride(payload.config);
      }
    };

    window.addEventListener("message", handleMessage);
    window.parent.postMessage({ type: "IDEORIN_PREVIEW_READY" }, window.location.origin);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  // Scroll progress ribbon fallback for browsers without native CSS scroll-timeline
  useEffect(() => {
    const bar = progressRef.current;
    if (!bar) return;
    if (typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${pct})`;
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [pathname]);

  // Progressive reveal observer fallback for .reveal-on-scroll elements
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".reveal-on-scroll"));
    if (!nodes.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach((el) => el.classList.add("is-revealed"));
      return;
    }
    if (typeof CSS !== "undefined" && CSS.supports("(animation-timeline: view()) and (animation-range: entry)")) {
      nodes.forEach((el) => el.classList.add("is-revealed"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  const safeExternalCss = isSafeClientCssUrl(liveConfig.customCssUrl) ? liveConfig.customCssUrl : "";

  return (
    <>
      <div className="site-scroll-ribbon" ref={progressRef} aria-hidden="true" />
      {safeExternalCss && (
        <link rel="stylesheet" href={safeExternalCss} data-ideorin-theme-link={liveConfig.id} />
      )}
      {liveConfig.customCss.trim() && (
        <style
          id="ideorin-custom-theme-css"
          dangerouslySetInnerHTML={{
            __html: liveConfig.customCss.replace(/<\/style/gi, "/* blocked */"),
          }}
        />
      )}
    </>
  );
}
