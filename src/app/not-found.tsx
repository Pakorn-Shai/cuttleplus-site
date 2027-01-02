import Link from "next/link";
import { BookOpen, Home, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="not-found-page" id="main-content">
      <div className="not-found-content">
        <span className="not-found-code">404</span>
        <SearchX size={52} strokeWidth={1.5} aria-hidden="true" />
        <h1>ไม่พบหน้าที่กำลังค้นหา</h1>
        <p>ลิงก์อาจถูกย้าย หมดอายุ หรือเนื้อหานี้เป็น Private</p>
        <div className="not-found-actions">
          <Link className="primary-button" href="/"><Home size={16} aria-hidden="true" /> กลับหน้าแรก</Link>
          <Link className="secondary-button" href="/knowledge"><BookOpen size={16} aria-hidden="true" /> ไปที่คลังความรู้</Link>
        </div>
      </div>
    </main>
  );
}