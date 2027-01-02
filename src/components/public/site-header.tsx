"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Menu, PenTool, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { sanitizeHref } from "@/lib/safe-url";
import { ColorModeToggle } from "./color-mode-toggle";

interface NavItem {
  label: string;
  url: string;
  visible: boolean;
  type?: string;
}

const defaultNav: NavItem[] = [
  { label: "Knowledge Base", url: "/knowledge", visible: true },
  { label: "Learning Hub", url: "/learning", visible: true },
  { label: "Web Tools", url: "/tools", visible: true },
  { label: "Portfolio", url: "/portfolio", visible: true },
];

export function SiteHeader({ siteName = "Ideorin Hub", navigationItems }: { siteName?: string; navigationItems?: NavItem[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const items = navigationItems && navigationItems.length > 0
    ? navigationItems.filter((item) => item.visible)
    : defaultNav;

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
    <header className="public-header" ref={headerRef}>
      <nav className="public-nav container" aria-label="เมนูหลัก">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true"><PenTool size={16} /></span>
          <span className="brand-name">{siteName}</span>
        </Link>
        <div className={`nav-links ${menuOpen ? "open" : ""}`} id="public-mobile-menu">
          {items.map((item) => {
            const isExternal = item.type === "external" || /^https?:\/\//i.test(item.url);
            if (isExternal) {
              const safeUrl = sanitizeHref(item.url);
              if (!safeUrl) return null;
              return (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  key={item.url}
                >
                  {item.label}
                </a>
              );
            }
            const isActive = pathname === item.url || (item.url !== "/" && pathname.startsWith(`${item.url}/`));
            return (
              <Link
                href={item.url as Route}
                onClick={() => setMenuOpen(false)}
                key={item.url}
                className={isActive ? "is-active" : undefined}
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
        <div className="nav-actions">
          <ColorModeToggle />
          <button
            className="icon-button mobile-menu"
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label={menuOpen ? "ปิดเมนู" : "เปิดเมนู"}
            aria-expanded={menuOpen}
            aria-controls="public-mobile-menu"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>
    </header>
  );
}
