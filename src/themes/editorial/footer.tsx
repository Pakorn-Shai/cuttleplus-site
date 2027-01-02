import Link from "next/link";
import type { Route } from "next";
import type { ThemeFooterProps } from "@/core/themes/contracts";

export function EditorialFooter({ siteName, footerText }: ThemeFooterProps) {
  return (
    <footer className="ed-footer">
      <div className="container">
        <p className="ed-footer-colophon">{siteName}</p>
        <p className="ed-footer-text">{footerText}</p>
        <nav className="ed-footer-links" aria-label="ลิงก์ท้ายหน้า">
          <Link href={"/knowledge" as Route}>Knowledge Base</Link>
          <Link href={"/learning" as Route}>Learning Hub</Link>
          <Link href={"/tools" as Route}>Web Tools</Link>
          <Link href={"/portfolio" as Route}>Portfolio</Link>
          <Link href={"/series" as Route}>Series</Link>
          <Link href={"/about" as Route}>เกี่ยวกับ</Link>
          <Link href={"/contact" as Route}>ติดต่อ</Link>
          <a href="/rss.xml">RSS</a>
          <a href="/sitemap.xml">Sitemap</a>
          <a href="/llms.txt">llms.txt</a>
        </nav>
        <p className="ed-footer-fineprint">© {new Date().getFullYear()} {siteName} — สงวนลิขสิทธิ์</p>
      </div>
    </footer>
  );
}