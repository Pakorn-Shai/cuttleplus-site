"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Menu, PenTool, X } from "lucide-react";
import { useState } from "react";

interface NavItem {
  label: string;
  url: string;
  visible: boolean;
}

const defaultNav: NavItem[] = [
  { label: "Knowledge Base", url: "/knowledge", visible: true },
  { label: "Learning Hub", url: "/learning", visible: true },
  { label: "Web Tools", url: "/tools", visible: true },
  { label: "Portfolio", url: "/portfolio", visible: true },
];

export function SiteHeader({ siteName = "Ideorin Hub", navigationItems }: { siteName?: string; navigationItems?: NavItem[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const items = navigationItems && navigationItems.length > 0
    ? navigationItems.filter((item) => item.visible)
    : defaultNav;

  return (
    <header className="public-header">
      <nav className="public-nav container" aria-label="เมนูหลัก">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true"><PenTool size={16} /></span>
          <span className="brand-name">{siteName}</span>
        </Link>
        <div className={`nav-links ${menuOpen ? "open" : ""}`} id="public-mobile-menu">
          {items.map((item) => {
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
