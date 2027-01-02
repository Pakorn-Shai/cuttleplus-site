import type { Route } from "next";
import Link from "next/link";
import { GraduationCap, Pencil, PlayCircle, Trash2 } from "lucide-react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { parseStoredDocument } from "@/core/content/document";
import type { ContentBlock } from "@/core/content/types";
import { getTrackMeta, LEARNING_TRACKS } from "@/core/learning/repository";
import { prisma } from "@/lib/prisma";
import { deleteLearningLessonAction, deleteLearningSubjectAction, saveLearningLessonAction, saveLearningSubjectAction } from "./actions";

const notices: Record<string, { tone: "success" | "error"; text: string }> = {
  subject_saved: { tone: "success", text: "บันทึกรายวิชาใน Learning Hub เรียบร้อยแล้ว" },
  lesson_saved: { tone: "success", text: "บันทึกบทเรียนและลิงก์ YouTube เรียบร้อยแล้ว" },
  deleted: { tone: "success", text: "ลบรายการแล้ว" },
  duplicate: { tone: "error", text: "Slug นี้ถูกใช้งานแล้ว กรุณาระบุชื่อหรือ Slug อื่น" },
  invalid: { tone: "error", text: "ข้อมูลไม่ครบหรือไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง" },
};

function blocksToSimpleLessonText(contentJson: unknown, fallbackPlainText: string): string {
  const doc = parseStoredDocument(contentJson);
  if (!doc.readerBlocks.length) return fallbackPlainText;
  return doc.readerBlocks
    .map((block: ContentBlock) => {
      if (block.type === "heading") return `${block.level === 3 ? "###" : "##"} ${block.text}`;
      if (block.type === "math-formula") return `$$${block.expression}$$`;
      if (block.type === "list") return block.items.map((item) => `- ${item}`).join("\n");
      if ("text" in block && typeof block.text === "string") return block.text;
      return "";
    })
    .filter(Boolean)
    .join("\n\n");
}

export default async function AdminLearningPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const [{ result }, subjects] = await Promise.all([
    searchParams,
    prisma.learningSubject.findMany({
      include: { lessons: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] } },
      orderBy: [{ track: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);
  const notice = result ? notices[result] : undefined;

  return (
    <main className="admin-content">
      <header className="admin-page-head">
        <div>
          <h2><GraduationCap size={20} style={{ verticalAlign: "middle", marginRight: 6 }} /> จัดการ Learning Hub</h2>
          <p>เพิ่มและแก้ไขรายวิชาและบทเรียนวิดีโอ YouTube สำหรับ ป.1–ม.6 และหมวดทักษะการทำงาน (Excel, Google Sheets ฯลฯ)</p>
        </div>
        <Link className="secondary-button" href={"/learning" as Route}>ดูหน้า Learning Hub</Link>
      </header>

      {notice && <p className={`admin-notice ${notice.tone}`}>{notice.text}</p>}

      {/* Create Subject */}
      <section className="admin-panel taxonomy-create">
        <div className="panel-head"><h3>เพิ่มรายวิชา / หลักสูตร</h3></div>
        <form action={saveLearningSubjectAction} className="taxonomy-form panel-body">
          <label>ชื่อรายวิชา<input name="name" required maxLength={120} placeholder="เช่น คณิตศาสตร์ ม.1, Excel สำหรับการทำงาน" /></label>
          <label>Slug<input name="slug" placeholder="เว้นว่างเพื่อสร้างอัตโนมัติ" maxLength={140} /></label>
          <label>
            กลุ่มการเรียนรู้ (Track)
            <select name="track" defaultValue="LOWER_SECONDARY">
              {LEARNING_TRACKS.map((t) => <option value={t.id} key={t.id}>{t.label}</option>)}
            </select>
          </label>
          <label>ระดับชั้น / ระดับความยาก<input name="gradeLevel" placeholder="เช่น ป.6, ม.1–ม.3, พื้นฐาน" maxLength={60} /></label>
          <label>ลำดับแสดงผล<input name="sortOrder" type="number" defaultValue={0} min={0} max={9999} /></label>
          <label>สีประจำวิชา<input name="color" type="color" defaultValue="#F28C38" /></label>
          <label>การมองเห็น<select name="visibility" defaultValue="PUBLIC"><option value="PUBLIC">Public</option><option value="UNLISTED">Unlisted</option><option value="PRIVATE">Private</option></select></label>
          <label>รูปปก (Cover URL)<input name="coverUrl" placeholder="https://... หรือ /uploads/..." maxLength={2000} /></label>
          <label className="wide">คำอธิบายรายวิชา<textarea name="description" maxLength={600} placeholder="สรุปสิ่งที่ผู้เรียนจะได้จากวิชานี้" /></label>
          <button className="primary-button" type="submit">สร้างรายวิชา</button>
        </form>
      </section>

      {/* Create Lesson */}
      {subjects.length > 0 && (
        <section className="admin-panel taxonomy-create">
          <div className="panel-head"><h3>เพิ่มบทเรียนวิดีโอ (YouTube + คำอธิบาย)</h3></div>
          <form action={saveLearningLessonAction} className="taxonomy-form panel-body">
            <label>
              รายวิชา
              <select name="subjectId" required>
                {subjects.map((s) => <option value={s.id} key={s.id}>{s.name} ({getTrackMeta(s.track).shortLabel})</option>)}
              </select>
            </label>
            <label>ชื่อบทเรียน<input name="title" required maxLength={200} placeholder="เช่น สมการเชิงเส้นตัวแปรเดียว" /></label>
            <label>บท / หัวข้อใหญ่ (Chapter)<input name="chapter" maxLength={140} placeholder="เช่น บทที่ 1 จำนวนเต็ม" /></label>
            <label>ระดับชั้นย่อย<input name="gradeLevel" maxLength={60} placeholder="เช่น ม.1, พื้นฐาน" /></label>
            <label>ลำดับบท<input name="position" type="number" defaultValue={1} min={1} max={9999} /></label>
            <label>สถานะ<select name="status" defaultValue="PUBLISHED"><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option></select></label>
            <label>การมองเห็น<select name="visibility" defaultValue="PUBLIC"><option value="PUBLIC">Public</option><option value="UNLISTED">Unlisted</option><option value="PRIVATE">Private</option></select></label>
            <label className="wide">ลิงก์ YouTube<input name="youtubeUrl" placeholder="https://www.youtube.com/watch?v=..." maxLength={2000} /></label>
            <label className="wide">สรุปสั้น (Summary)<input name="summary" placeholder="สรุปเนื้อหาบทเรียน 1–2 บรรทัด" maxLength={500} /></label>
            <label className="wide">
              เนื้อหาประกอบ (รองรับ ## หัวข้อ, - รายการ, $$สูตรคณิตศาสตร์$$)
              <textarea name="bodyText" rows={6} placeholder={"## สรุปแนวคิดสำคัญ\nอธิบายเนื้อหาเพิ่มเติมจากวิดีโอ...\n\n$$a^2 + b^2 = c^2$$\n\n- ตัวอย่างโจทย์ข้อ 1\n- แบบฝึกหัดทบทวน"} />
            </label>
            <label className="wide">Slug บทความ Knowledge Base ที่เกี่ยวข้อง (คั่นด้วย comma)<input name="relatedSlugs" placeholder="เช่น sql-basics, excel-xlookup" /></label>
            <button className="primary-button" type="submit">เพิ่มบทเรียน</button>
          </form>
        </section>
      )}

      {/* Existing Subjects & Lessons */}
      <section className="taxonomy-list">
        {subjects.map((subject) => (
          <details className="taxonomy-card" key={subject.id} open>
            <summary>
              <span className="taxonomy-icon"><GraduationCap size={15} /></span>
              <div>
                <strong>{subject.name}</strong>
                <span>{getTrackMeta(subject.track).shortLabel}{subject.gradeLevel ? ` · ${subject.gradeLevel}` : ""} · {subject.lessons.length} บทเรียน · {subject.visibility.toLowerCase()}</span>
              </div>
              <Link className="text-link" href={`/learning/${subject.slug}` as Route}>เปิดดู →</Link>
            </summary>
            <div className="panel-body">
              <details style={{ marginBottom: 14 }}>
                <summary className="text-link" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Pencil size={13} /> แก้ไขข้อมูลรายวิชา
                </summary>
                <form action={saveLearningSubjectAction} className="taxonomy-form" style={{ marginTop: 10 }}>
                  <input type="hidden" name="id" value={subject.id} />
                  <label>ชื่อรายวิชา<input name="name" defaultValue={subject.name} required maxLength={120} /></label>
                  <label>Slug<input name="slug" defaultValue={subject.slug} maxLength={140} /></label>
                  <label>
                    กลุ่มการเรียนรู้
                    <select name="track" defaultValue={subject.track}>
                      {LEARNING_TRACKS.map((t) => <option value={t.id} key={t.id}>{t.label}</option>)}
                    </select>
                  </label>
                  <label>ระดับชั้น<input name="gradeLevel" defaultValue={subject.gradeLevel ?? ""} maxLength={60} /></label>
                  <label>ลำดับแสดงผล<input name="sortOrder" type="number" defaultValue={subject.sortOrder} min={0} max={9999} /></label>
                  <label>สีประจำวิชา<input name="color" type="color" defaultValue={subject.color ?? "#F28C38"} /></label>
                  <label>
                    การมองเห็น
                    <select name="visibility" defaultValue={subject.visibility}>
                      <option value="PUBLIC">Public</option>
                      <option value="UNLISTED">Unlisted</option>
                      <option value="PRIVATE">Private</option>
                    </select>
                  </label>
                  <label>รูปปก (Cover URL)<input name="coverUrl" defaultValue={subject.coverUrl ?? ""} maxLength={2000} /></label>
                  <label className="wide">คำอธิบายรายวิชา<textarea name="description" defaultValue={subject.description ?? ""} maxLength={600} /></label>
                  <button className="primary-button" type="submit">บันทึกการแก้ไขรายวิชา</button>
                </form>
              </details>

              {subject.lessons.length === 0 ? (
                <p className="muted">ยังไม่มีบทเรียนในวิชานี้</p>
              ) : (
                <ul className="scheduled-simple-list">
                  {subject.lessons.map((lesson) => {
                    const bodyText = blocksToSimpleLessonText(lesson.contentJson, lesson.plainText);
                    return (
                      <li key={lesson.id} style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <div>
                            <PlayCircle size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                            <strong>บทที่ {lesson.position}: {lesson.title}</strong>
                            {lesson.chapter && <span className="muted"> · {lesson.chapter}</span>}
                            <span className={`status-badge ${lesson.status.toLowerCase()}`} style={{ marginLeft: 8 }}>{lesson.status.toLowerCase()}</span>
                            <span className={`status-badge ${lesson.visibility.toLowerCase()}`} style={{ marginLeft: 6 }}>{lesson.visibility.toLowerCase()}</span>
                          </div>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <Link className="text-link" href={`/learning/${subject.slug}/${lesson.slug}` as Route}>ดูบทเรียน</Link>
                            <form action={deleteLearningLessonAction}>
                              <input type="hidden" name="id" value={lesson.id} />
                              <ConfirmButton className="icon-button" type="submit" aria-label="ลบบทเรียน" message={`ลบบทเรียน "${lesson.title}"?`}>
                                <Trash2 size={14} />
                              </ConfirmButton>
                            </form>
                          </div>
                        </div>
                        <details>
                          <summary className="text-link" style={{ cursor: "pointer", fontSize: ".85rem", display: "inline-flex", alignItems: "center", gap: 5 }}>
                            <Pencil size={12} /> แก้ไขบทเรียน
                          </summary>
                          <form action={saveLearningLessonAction} className="taxonomy-form" style={{ marginTop: 10 }}>
                            <input type="hidden" name="id" value={lesson.id} />
                            <input type="hidden" name="subjectId" value={subject.id} />
                            <label>ชื่อบทเรียน<input name="title" defaultValue={lesson.title} required maxLength={200} /></label>
                            <label>Slug<input name="slug" defaultValue={lesson.slug} maxLength={200} /></label>
                            <label>บท (Chapter)<input name="chapter" defaultValue={lesson.chapter ?? ""} maxLength={140} /></label>
                            <label>ระดับชั้นย่อย<input name="gradeLevel" defaultValue={lesson.gradeLevel ?? ""} maxLength={60} /></label>
                            <label>ลำดับบท<input name="position" type="number" defaultValue={lesson.position} min={1} max={9999} /></label>
                            <label>สถานะ<select name="status" defaultValue={lesson.status}><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option></select></label>
                            <label>การมองเห็น<select name="visibility" defaultValue={lesson.visibility}><option value="PUBLIC">Public</option><option value="UNLISTED">Unlisted</option><option value="PRIVATE">Private</option></select></label>
                            <label className="wide">ลิงก์ YouTube<input name="youtubeUrl" defaultValue={lesson.youtubeUrl ?? ""} maxLength={2000} /></label>
                            <label className="wide">สรุปสั้น (Summary)<input name="summary" defaultValue={lesson.summary ?? ""} maxLength={500} /></label>
                            <label className="wide">เนื้อหาประกอบ<textarea name="bodyText" rows={5} defaultValue={bodyText} /></label>
                            <label className="wide">Slug บทความที่เกี่ยวข้อง<input name="relatedSlugs" defaultValue={lesson.relatedContentSlugs.join(", ")} /></label>
                            <button className="primary-button" type="submit">บันทึกการแก้ไขบทเรียน</button>
                          </form>
                        </details>
                      </li>
                    );
                  })}
                </ul>
              )}
              <form action={deleteLearningSubjectAction} style={{ marginTop: 12 }}>
                <input type="hidden" name="id" value={subject.id} />
                <ConfirmButton className="danger-button" type="submit" message={`ลบรายวิชา "${subject.name}" และบทเรียนทั้งหมดภายใน?`}>
                  <Trash2 size={14} /> ลบรายวิชานี้
                </ConfirmButton>
              </form>
            </div>
          </details>
        ))}
      </section>
    </main>
  );
}
