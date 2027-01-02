"use client";

import { useState } from "react";
import { Check, Copy, Send } from "lucide-react";

export function ContactForm({ contactEmail }: { contactEmail?: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Data / BI & Automation");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const formattedBody = `ชื่อผู้ติดต่อ: ${name}\nอีเมลตอบกลับ: ${email}\nหัวข้อ: ${topic}\n\n${message}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(formattedBody);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    setSubmitted(true);
    if (contactEmail) {
      const subject = `[Contact] ${topic} — ${name.trim()}`;
      const mailto = `mailto:${encodeURIComponent(contactEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(formattedBody)}`;
      window.location.href = mailto;
    }
  }

  return (
    <section className="contact-form-card" aria-labelledby="contact-form-heading">
      <h2 id="contact-form-heading">ส่งข้อความติดต่อ</h2>
      <p className="muted">
        {contactEmail
          ? "กรอกรายละเอียดด้านล่างเพื่อเปิดอีเมลพร้อมข้อความทันที หรือคัดลอกข้อความไปส่งในช่องทางที่สะดวก"
          : "กรอกรายละเอียดด้านล่างเพื่อจัดรูปแบบข้อความ แล้วกดคัดลอกไปส่งผ่านช่องทางติดต่อที่สะดวกได้เลยครับ"}
      </p>
      <form className="contact-form" onSubmit={handleSubmit}>
        <div className="contact-form-row">
          <label htmlFor="contact-name">
            ชื่อของคุณ
            <input
              id="contact-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ชื่อ-นามสกุล หรือชื่อเล่น"
            />
          </label>
          <label htmlFor="contact-email">
            อีเมลสำหรับตอบกลับ
            <input
              id="contact-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
        </div>
        <label htmlFor="contact-topic">
          หัวข้อที่ต้องการพูดคุย
          <select id="contact-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="Data / BI & Automation">Data / BI & Automation</option>
            <option value="Web Development / Tools">พัฒนาเว็บไซต์ / Web Tools</option>
            <option value="Teaching / Learning Content">บทเรียน / การสอน / วิทยากร</option>
            <option value="General Inquiry">สอบถามทั่วไป / แลกเปลี่ยนความรู้</option>
          </select>
        </label>
        <label htmlFor="contact-message">
          รายละเอียดข้อความ
          <textarea
            id="contact-message"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="เล่าโจทย์ ความต้องการ หรือรายละเอียดคร่าว ๆ ได้เลยครับ"
          />
        </label>
        <div className="contact-form-actions">
          {contactEmail && (
            <button type="submit" className="primary-button">
              <Send size={15} aria-hidden="true" /> เปิดแอปอีเมลเพื่อส่ง
            </button>
          )}
          <button type="button" className={contactEmail ? "secondary-button" : "primary-button"} onClick={handleCopy} disabled={!message.trim()}>
            {copied ? <><Check size={15} aria-hidden="true" /> คัดลอกข้อความแล้ว</> : <><Copy size={15} aria-hidden="true" /> คัดลอกข้อความ</>}
          </button>
        </div>
        {submitted && (
          <p className="contact-form-note" role="status">
            {contactEmail
              ? `กำลังเปิดแอปอีเมลส่งไปยัง ${contactEmail} หากไม่เปิดอัตโนมัติสามารถกดปุ่ม "คัดลอกข้อความ" ได้เลยครับ`
              : "คัดลอกข้อความแล้วส่งผ่านช่องทาง GitHub หรือ Social Links ด้านบนได้เลยครับ"}
          </p>
        )}
      </form>
    </section>
  );
}
