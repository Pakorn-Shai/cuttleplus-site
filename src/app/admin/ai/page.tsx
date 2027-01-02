import { Clock3, Sparkles } from "lucide-react";
import { AIGenerateForm } from "@/components/admin/ai-generate-form";
import { AIProviderCheck } from "@/components/admin/ai-provider-check";
import { AIStatsDashboard } from "@/components/admin/ai-stats-dashboard";
import { AISuggestionCard, type SuggestionChangeView } from "@/components/admin/ai-suggestion-card";
import { getOpenRouterModel } from "@/core/ai/openrouter";
import { readabilitySuggestionSchema } from "@/core/ai/suggestion";
import { prisma } from "@/lib/prisma";
import { editSuggestionAction, restoreSuggestionAction, reviewSuggestionAction } from "./actions";

const protectedBlockTypes = new Set(["code", "executable-code", "formula-example", "automation-script", "image", "embed"]);

function originalSnapshot(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as { title?: unknown; excerpt?: unknown; blocks?: unknown };
  if (typeof record.title !== "string" || typeof record.excerpt !== "string" || !Array.isArray(record.blocks)) return null;
  return { title: record.title, excerpt: record.excerpt, blocks: record.blocks as Record<string, unknown>[] };
}

function blockText(block: Record<string, unknown> | undefined) {
  if (!block) return "ไม่พบบล็อกต้นฉบับ";
  if (typeof block.text === "string") return block.text;
  if (Array.isArray(block.items)) return block.items.filter((item): item is string => typeof item === "string").join(" · ");
  return typeof block.code === "string" ? block.code : "";
}

function blockType(block: Record<string, unknown> | undefined) {
  if (!block) return "unknown";
  return typeof block.type === "string" ? block.type : "unknown";
}

function isProtected(block: Record<string, unknown> | undefined) {
  return protectedBlockTypes.has(blockType(block));
}

export default async function AIWorkspacePage({ searchParams }: { searchParams: Promise<{ contentId?: string; error?: string; reviewed?: string; restored?: string }> }) {
  const [query, contents, suggestions, jobs] = await Promise.all([
    searchParams,
    prisma.content.findMany({ where: { deletedAt: null }, select: { id: true, title: true }, orderBy: { updatedAt: "desc" } }),
    prisma.aISuggestion.findMany({ where: { status: "PENDING" }, include: { content: { select: { title: true } }, job: true }, orderBy: { createdAt: "desc" } }),
    prisma.aIJob.findMany({ include: { content: { select: { title: true } } }, orderBy: { createdAt: "desc" }, take: 12 }),
  ]);
  const model = getOpenRouterModel();

  const readableCards = suggestions.flatMap((item) => {
    const proposed = readabilitySuggestionSchema.safeParse(item.suggestedJson);
    const original = originalSnapshot(item.originalJson);
    if (!proposed.success || !original) return [];
    const originalBlocks = new Map(original.blocks.map((block) => [String(block.id), block]));
    const changes: SuggestionChangeView[] = proposed.data.changes.map((change) => {
      const origBlock = originalBlocks.get(change.blockId);
      const locked = isProtected(origBlock) || change.locked === true;
      const origText = blockText(origBlock);
      const suggText = change.replacementItems?.join(" · ") ?? change.replacementText ?? change.replacementTitle ?? "";
      const hasChange = origText !== suggText && suggText !== "";
      const field: SuggestionChangeView["field"] = change.replacementItems
        ? "replacementItems"
        : change.replacementTitle
          ? "replacementTitle"
          : "replacementText";
      return {
        blockId: change.blockId,
        blockType: blockType(origBlock),
        locked,
        origText,
        suggText,
        hasChange,
        reason: change.reason,
        field,
        editDefaultValue: change.replacementItems?.join("\n") ?? change.replacementText ?? change.replacementTitle ?? "",
      };
    });
    return [{
      item,
      proposed: proposed.data,
      original,
      changes,
    }];
  });

  return (
    <main className="admin-content">
      <header className="admin-page-head">
        <div>
          <h2>AI Workspace</h2>
          <p>Typhoon สร้าง Suggested Version แยกจากต้นฉบับ และเปลี่ยนเนื้อหาได้เมื่อ Owner กด Accept เท่านั้น</p>
        </div>
        <span className="status-badge unlisted">{model}</span>
      </header>
      {query.error === "content_changed" && <div className="admin-alert">บทความถูกแก้หลังสร้าง suggestion กรุณาสร้าง suggestion ใหม่เพื่อป้องกันการเขียนทับข้อมูลล่าสุด</div>}
      {query.reviewed && <div className="admin-success">{query.reviewed === "accept" ? "ยอมรับ suggestion และสร้าง AI revision แล้ว" : "ปฏิเสธ suggestion แล้ว โดยต้นฉบับไม่ถูกเปลี่ยน"}</div>}
      {query.restored && <div className="admin-success">คืนค่า suggestion กลับเป็นต้นฉบับแล้ว</div>}
      <section className="admin-panel ai-create-panel">
        <div className="panel-head"><h3>ปรับความอ่านง่าย</h3></div>
        <div className="panel-body">
          <AIProviderCheck />
          <AIGenerateForm contents={contents} initialContentId={query.contentId} />
          <p className="ai-provider-note">Provider: Typhoon · Model: {model} · ระบบไม่ส่ง temperature เพื่อรองรับ reasoning models</p>
        </div>
      </section>
      <section className="ai-review-list">
        <h3>รอตรวจสอบ ({readableCards.length})</h3>
        {readableCards.map(({ item, proposed, original, changes }) => (
          <AISuggestionCard
            key={item.id}
            suggestionId={item.id}
            contentTitle={item.content.title}
            summary={proposed.summary}
            model={item.job.model}
            originalTitle={original.title}
            originalExcerpt={original.excerpt}
            proposedTitle={proposed.title}
            proposedExcerpt={proposed.excerpt}
            changes={changes}
            reviewAction={reviewSuggestionAction}
            editAction={editSuggestionAction}
            restoreAction={restoreSuggestionAction}
          />
        ))}
        {!readableCards.length && <div className="empty-state"><Sparkles size={32} /><h3>ไม่มี suggestion รอตรวจ</h3></div>}
      </section>
      <section className="admin-panel ai-job-panel">
        <div className="panel-head"><h3>งานล่าสุด</h3></div>
        <div className="panel-body">
          {jobs.map((job) => (
            <div className="ai-job-row" key={job.id}>
              <Clock3 size={14} />
              <div>
                <strong>{job.content?.title ?? "เนื้อหาถูกลบ"}</strong>
                <span>{job.model} · {job.inputTokens ?? 0}/{job.outputTokens ?? 0} tokens</span>
                {job.errorMessage && <small className="ai-job-error">{job.errorMessage}</small>}
              </div>
              <span className={`status-badge ${job.status.toLowerCase()}`}>{job.status.toLowerCase()}</span>
            </div>
          ))}
          {!jobs.length && <p className="muted">ยังไม่มีประวัติการเรียก AI</p>}
        </div>
      </section>
      <section className="admin-panel ai-stats-panel">
        <div className="panel-head"><h3>สถิติการใช้งาน AI</h3></div>
        <div className="panel-body"><AIStatsDashboard /></div>
      </section>
    </main>
  );
}