import { FileText, Image as ImageIcon, Pencil, Search, Trash2 } from "lucide-react";
import { deleteMediaAction, updateMediaMetadataAction } from "./actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { CopyUrlButton } from "@/components/admin/copy-url-button";
import { MediaUploadForm } from "@/components/admin/media-upload-form";
import { prisma } from "@/lib/prisma";
import { sanitizeHref } from "@/lib/safe-url";

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string; q?: string; type?: string }> }) {
  const [media, query] = await Promise.all([
    prisma.media.findMany({ include: { _count: { select: { coverFor: true } } }, orderBy: { createdAt: "desc" } }),
    searchParams,
  ]);

  const q = query.q?.trim().toLowerCase() ?? "";
  const typeFilter = query.type ?? "";
  const filtered = media.filter((item) => {
    if (typeFilter && !item.mimeType.startsWith(typeFilter)) return false;
    if (q) {
      const searchable = [item.fileName, item.altText, item.caption, item.credit, item.sourceUrl].filter(Boolean).join(" ").toLowerCase();
      if (!searchable.includes(q)) return false;
    }
    return true;
  });

  return (
    <main className="admin-content">
      <header className="admin-page-head">
        <div>
          <h2>คลังสื่อ</h2>
          <p>อัปโหลด แก้ไขข้อมูล และจัดการไฟล์ผ่าน storage adapter ที่แยกจาก Database</p>
        </div>
      </header>
      {query.error === "in_use" && <div className="admin-alert">ลบไฟล์นี้ไม่ได้ เพราะยังถูกใช้เป็นภาพปกของเนื้อหา</div>}
      {query.error === "invalid" && <div className="admin-alert">ข้อมูลไม่ถูกต้อง กรุณาระบุ Alt text</div>}
      {query.saved === "1" && <p className="admin-notice success">บันทึกข้อมูลสื่อเรียบร้อยแล้ว</p>}

      <section className="admin-panel media-uploader">
        <div className="panel-head"><h3>อัปโหลดสื่อใหม่</h3></div>
        <div className="panel-body"><MediaUploadForm /></div>
      </section>

      <form className="admin-filters" method="get">
        <label className="search-box">
          <span className="sr-only">ค้นหาสื่อ</span>
          <Search size={15} />
          <input className="admin-search" name="q" defaultValue={query.q} placeholder="ค้นหาชื่อไฟล์, alt text, caption..." />
        </label>
        <select className="filter-select" name="type" defaultValue={typeFilter}>
          <option value="">ทุกประเภท</option>
          <option value="image/">Images</option>
          <option value="video/">Videos</option>
          <option value="application/pdf">PDF</option>
        </select>
        <button className="secondary-button" type="submit">กรอง</button>
        {(q || typeFilter) && <a className="text-link" href="/admin/media">ล้าง</a>}
      </form>
      <p className="admin-result-count">แสดง {filtered.length} จาก {media.length} รายการ</p>

      <section className="media-grid">
        {filtered.map((item) => {
          const sizeKB = item.fileSize / 1024;
          const sizeDisplay = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB.toFixed(1)} KB`;
          const dimensionDisplay = item.width && item.height ? `${item.width}×${item.height}px` : null;
          const safeUrl = sanitizeHref(item.publicUrl);
          const isImage = item.mimeType.startsWith("image/");
          return (
            <article className="media-card" key={item.id}>
              <div
                className="media-preview"
                role="img"
                aria-label={item.altText ?? item.fileName}
                style={safeUrl && isImage ? { backgroundImage: `url("${safeUrl.replace(/"/g, "%22")}")` } : undefined}
              >
                {(!safeUrl || !isImage) && (item.mimeType === "application/pdf" ? <FileText size={30} /> : <ImageIcon size={30} />)}
              </div>
              <div className="media-meta">
                <strong>{item.fileName}</strong>
                <span>{item.mimeType} · {sizeDisplay}{dimensionDisplay && ` · ${dimensionDisplay}`}</span>
                <p>{item.altText ?? "ไม่มี alt text"}</p>
                {item.caption && <p className="muted" style={{ fontSize: ".8rem" }}>{item.caption}</p>}
                <div>
                  <span className={`status-badge ${item.visibility.toLowerCase()}`}>{item.visibility.toLowerCase()}</span>
                  {item._count.coverFor > 0 && <span className="status-badge published">ภาพปก {item._count.coverFor}</span>}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                {safeUrl && <CopyUrlButton url={safeUrl} />}
                <form action={deleteMediaAction}>
                  <input name="id" type="hidden" value={item.id} />
                  <ConfirmButton className="danger-button" type="submit" message={`ลบไฟล์ "${item.fileName}" ถาวร?`}>
                    <Trash2 size={14} /> ลบ
                  </ConfirmButton>
                </form>
              </div>
              <details style={{ marginTop: 8 }}>
                <summary className="text-link" style={{ cursor: "pointer", fontSize: ".82rem", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Pencil size={12} /> แก้ไขข้อมูลสื่อ
                </summary>
                <form action={updateMediaMetadataAction} className="taxonomy-form" style={{ marginTop: 8 }}>
                  <input type="hidden" name="id" value={item.id} />
                  <label className="wide">Alt text<input name="altText" defaultValue={item.altText ?? item.fileName} required maxLength={240} /></label>
                  <label className="wide">Caption<input name="caption" defaultValue={item.caption ?? ""} maxLength={400} placeholder="คำบรรยายใต้ภาพ" /></label>
                  <label className="wide">Credit<input name="credit" defaultValue={item.credit ?? ""} maxLength={240} placeholder="แหล่งที่มา / เครดิต" /></label>
                  <label className="wide">
                    การมองเห็น
                    <select name="visibility" defaultValue={item.visibility}>
                      <option value="PRIVATE">Private</option>
                      <option value="UNLISTED">Unlisted</option>
                      <option value="PUBLIC">Public</option>
                    </select>
                  </label>
                  <button className="primary-button" type="submit">บันทึกข้อมูลสื่อ</button>
                </form>
              </details>
            </article>
          );
        })}
      </section>
      {!filtered.length && <div className="empty-state"><ImageIcon size={32} /><h3>ไม่พบสื่อที่ตรงกับตัวกรอง</h3><p>ลองเปลี่ยนคำค้นหรือประเภท</p></div>}
    </main>
  );
}