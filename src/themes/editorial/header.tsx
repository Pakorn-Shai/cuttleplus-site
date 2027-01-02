"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ColorModeToggle } from "@/components/public/color-mode-toggle";
import type { ThemeHeaderProps } from "@/core/themes/contracts";
import { sanitizeHref } from "@/lib/safe-url";

const fallbackNav = [
  { label: "Knowledge Base", url: "/knowledge", visible: true },
  { label: "Learning Hub", url: "/learning", visible: true },
  { label: "Web Tools", url: "/tools", visible: true },
  { label: "Portfolio", url: "/portfolio", visible: true },
];

const noopSubscribe = () => () => {};
function getClientTodayLabel() {
  try {
    return new Intl.DateTimeFormat("th-TH", { dateStyle: "full", timeZone: "Asia/Bangkok" }).format(new Date());
  } catch {
    return "";
  }
}

export function EditorialHeader({ siteName, navigationItems }: ThemeHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const today = useSyncExternalStore(noopSubscribe, getClientTodayLabel, () => "");
  const items = navigationItems.length > 0 ? navigationItems.filter((item) => item.visible) : fallbackNav;

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  return (
    <header className="ed-header" ref={headerRef}>
      <div className="ed-masthead container">
        <p className="ed-masthead-meta" suppressHydrationWarning>{today || "\u00A0"}</p>
        <Link className="ed-masthead-title" href="/">{siteName}</Link>
        <p className="ed-masthead-tag">From Sketch to Reality · คลังความรู้ บทเรียน เครื่องมือ และผลงาน</p>
      </div>
      <nav className="ed-navbar" aria-label="เมนูหลัก">
        <div className="container ed-navbar-inner">
          <button
            className="ed-navbar-mobile-trigger"
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-controls="ed-nav-links"
          >
            {menuOpen ? <X size={16} /> : <Menu size={16} />} เมนู
          </button>
          <div className={`ed-nav-links ${menuOpen ? "open" : ""}`} id="ed-nav-links">
            {items.map((item) => {
              const isExternal = /^https?:\/\//i.test(item.url);
              if (isExternal) {
                const safeUrl = sanitizeHref(item.url);
                if (!safeUrl) return null;
                return (
                  <a
                    key={item.url}
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                );
              }
              const isActive = pathname === item.url || (item.url !== "/" && pathname.startsWith(`${item.url}/`));
              return (
                <Link
                  key={item.url}
                  href={item.url as Route}
                  className={isActive ? "is-active" : undefined}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <ColorModeToggle />
        </div>
      </nav>
    </header>
  );
}