import { BookOpen, LockKeyhole } from "lucide-react";
import { isAuthConfigured } from "@/lib/auth";
import { loginAction } from "./actions";

export const metadata = { title: "เข้าสู่ระบบ", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; revoked?: string }> }) {
  const configured = isAuthConfigured();
  const params = await searchParams;
  const error = params.error;
  const revoked = params.revoked === "1";
  return (
    <main className="login-page" id="main-content">
      <section className="login-card">
        <span className="brand-mark" aria-hidden="true"><BookOpen size={20} /></span>
        <p className="eyebrow">Ideorin Hub Owner</p>
        <h1>เข้าสู่พื้นที่จัดการ</h1>
        <p className="muted">Admin ใช้สำหรับเจ้าของคลังความรู้เพียงคนเดียว</p>
        {!configured && <div className="login-alert">ตั้งค่า OWNER_EMAIL หรือ ADMIN_USERNAME พร้อม ADMIN_PASSWORD และ ADMIN_SESSION_SECRET ใน .env ก่อนเข้าสู่ระบบ</div>}
        {revoked && <div className="login-alert">ยกเลิกทุก Session แล้ว กรุณาเข้าสู่ระบบใหม่</div>}
        {error === "invalid" && <div className="login-alert" role="alert">ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง</div>}
        {error === "rate_limited" && <div className="login-alert" role="alert">ลองเข้าสู่ระบบหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่</div>}
        <form action={loginAction} className="login-form">
          <label htmlFor="login-identifier">
            อีเมลหรือชื่อผู้ใช้
            <input id="login-identifier" name="identifier" type="text" required autoComplete="username" />
          </label>
          <label htmlFor="login-password">
            รหัสผ่าน
            <input id="login-password" name="password" type="password" required autoComplete="current-password" />
          </label>
          <button className="primary-button" type="submit" disabled={!configured}>
            <LockKeyhole size={15} aria-hidden="true" /> เข้าสู่ระบบ
          </button>
        </form>
      </section>
    </main>
  );
}
