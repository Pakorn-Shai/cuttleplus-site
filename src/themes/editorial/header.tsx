"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import type { ThemeHeaderProps } from "@/core/themes/contracts";

const fallbackNav = [
  { label: "Knowledge Base", url: "/knowledge", visible: true },
  { label: "Learning Hub", url: "/learning", visible: true },
  { label: "Web Tools", url: "/tools", visible: true },
  { label: "Portfolio", url: "/portfolio", visible: true },
];

function todayLabel() {
  try {
    return new Intl.DateTimeFormat("th-TH", { dateStyle: "full", timeZone: "Asia/Bangkok" }).format(new Date());
  } catch {
    return "";
  }
}

export function EditorialHeader({ siteName, navigationItems }: ThemeHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const items = navigationItems.length > 0 ? navigationItems.filter((item) => item.visible) : fallbackNav;

  return (
    <header className="ed-header">
      <div className="ed-masthead container">
        <p className="ed-masthead-meta">{todayLabel()}</p>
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
        </div>
      </nav>
    </header>
  );
}