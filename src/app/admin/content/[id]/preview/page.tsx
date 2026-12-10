import { ArrowLeft, Pencil } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleReader } from "@/components/public/article-reader";
import { contentRepository } from "@/core/content/repository";
import { prisma } from "@/lib/prisma";
import { confirmNotionMatchAction, updateContentStatusAction } from "../../actions";

export default async function AdminContentPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [content, record] = await Promise.all([
    contentRepository.findById(id),
    prisma.content.findFirst({ where: { id, deletedAt: null }, select: { updatedAt: true, importTargetId: true, importTargetUpdatedAt: true } }),
  ]);
  if (!content || !record) notFound();
  const target = record.importTargetId ? await prisma.content.findFirst({
    where: { id: record.importTargetId, deletedAt: null },
    select: { slug: true, title: true, updatedAt: true },
  }) : null;
  const changed = !!record.importTargetId && (!target || target.updatedAt.getTime() !== record.importTargetUpdatedAt?.getTime());
  const review = content.status === "in_review";

  return <main className="admin-content admin-preview">
    <header className="admin-page-head">
      <div>
        <Link className="text-link" href="/admin/content"><ArrowLeft size={14} /> กลับไปรายการ</Link>
        <h2>ตรวจทานบทความ</h2>
        <p>{content.status} · {content.visibility}</p>
      </div>
      <Link className="secondary-button" href={`/admin/content/${content.id}/edit` as Route}><Pencil size={14} /> แก้ไขบทความ</Link>
    </header>
    {target && <p className="admin-notice">ฉบับจาก Notion จะเผยแพร่ที่ URL เดิม <Link className="text-link" href={`/knowledge/${target.slug}`}>{target.title}</Link></p>}
    {changed && <p className="admin-notice error" role="alert">ต้นฉบับใน CMS เปลี่ยนหลังจับคู่ กรุณาตรวจต้นฉบับและฉบับจาก Notion ก่อนยืนยันการจับคู่ใหม่</p>}
    {changed && target && <form action={confirmNotionMatchAction}>
      <input name="id" type="hidden" value={content.id} />
      <input name="targetVersion" type="hidden" value={target.updatedAt.toISOString()} />
      <button className="secondary-button">ยืนยันจับคู่กับต้นฉบับล่าสุด</button>
    </form>}
    <article className="admin-preview-paper">
      <header className="article-header">
        <span className="pill">{content.category.name}</span>
        <h1>{content.title}</h1>
        <p className="article-excerpt">{content.subtitle || content.excerpt}</p>
      </header>
      {content.cover && <figure className="article-figure article-cover">
        {/* eslint-disable-next-line @next/next/no-img-element -- The session authorizes draft covers. */}
        <img src={content.cover.url} alt={content.cover.alt} />
      </figure>}
      <ArticleReader blocks={content.blocks} />
    </article>
    {(review || content.status === "draft" || content.status === "inbox") && <form className="editor-actions" action={updateContentStatusAction}>
      <input type="hidden" name="contentId" value={content.id} />
      <input type="hidden" name="version" value={record.updatedAt.toISOString()} />
      {review && <button className="secondary-button" name="action" value="draft" type="submit">ส่งกลับฉบับร่าง</button>}
      {review ? <button className="primary-button" name="action" value="publish" type="submit" disabled={changed}>ยืนยันเผยแพร่</button>
        : <button className="primary-button" name="action" value="review" type="submit" disabled={changed}>ส่งเข้าคิวตรวจทาน</button>}
    </form>}
  </main>;
}
