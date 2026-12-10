import Link from "next/link";

export function SiteFooter({ siteName = "Knowledge & Creation Hub", footerText = "From Sketch to Reality" }: { siteName?: string; footerText?: string }) {
  return (
    <footer className="public-footer">
      <div className="container footer-grid">
        <span>© {new Date().getFullYear()} {siteName} — {footerText}</span>
        <nav className="footer-links" aria-label="เมนูท้ายหน้า">
          <Link href="/knowledge">Knowledge</Link><Link href="/learning">Learning</Link><Link href="/tools">Tools</Link><Link href="/portfolio">Portfolio</Link>
          <Link href="/resume">Resume</Link><Link href="/contact">Contact</Link><a href="/sitemap.xml">Sitemap</a>
        </nav>
      </div>
    </footer>
  );
}
