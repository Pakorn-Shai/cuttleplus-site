import Link from "next/link";
import type { Route } from "next";

export function SiteFooter({ siteName = "Ideorin Hub", footerText = "Every idea begins with a blank page." }: { siteName?: string; footerText?: string }) {
  return (
    <footer className="public-footer">
      <div className="container footer-grid">
        <div className="footer-brand-col">
          <strong>{siteName}</strong>
          <p>{footerText}</p>
        </div>
        <nav className="footer-links-col" aria-label="ลิงก์ท้ายหน้า">
          <Link href="/knowledge">Knowledge Base</Link>
          <Link href={"/learning" as Route}>Learning Hub</Link>
          <Link href={"/tools" as Route}>Web Tools</Link>
          <Link href={"/portfolio" as Route}>Portfolio</Link>
          <Link href={"/resume" as Route}>Resume</Link>
          <Link href={"/series" as Route}>Series</Link>
          <Link href={"/categories" as Route}>หมวดหมู่</Link>
          <Link href={"/archive" as Route}>Archive</Link>
          <Link href={"/about" as Route}>เกี่ยวกับ</Link>
          <Link href={"/contact" as Route}>ติดต่อ</Link>
          <a href="/rss.xml">RSS</a>
          <a href="/sitemap.xml">Sitemap</a>
          <a href="/llms.txt">llms.txt</a>
        </nav>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} {siteName}</span>
        <span>Built for clarity · SEO / AEO / GEO ready</span>
      </div>
    </footer>
  );
}
