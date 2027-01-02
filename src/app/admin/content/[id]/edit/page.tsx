import { EditorLoader } from "@/components/editor/editor-loader";
import { RelationsManager } from "@/components/admin/relations-manager";
import { addContentRelationAction, removeContentRelationAction } from "@/app/admin/content/actions";
import { getEditorDraft, getEditorTaxonomyOptions } from "@/core/content/editor-service";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

export default async function EditContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [draft, taxonomy, relations, allContent] = await Promise.all([
    getEditorDraft(id),
    getEditorTaxonomyOptions(),
    prisma.contentRelation.findMany({
      where: { sourceContentId: id },
      include: { targetContent: { select: { id: true, title: true, slug: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.content.findMany({
      where: { deletedAt: null },
      select: { id: true, title: true },
      orderBy: { updatedAt: "desc" },
      take: 200,
    }),
  ]);
  if (!draft) notFound();

  const initialRelations = relations.map((rel) => ({
    id: rel.targetContent.id,
    title: rel.targetContent.title,
    slug: rel.targetContent.slug,
    relationType: rel.relationType,
  }));

  return (
    <>
      <EditorLoader initialDraft={draft} taxonomy={taxonomy} />
      <section className="admin-content" style={{ paddingTop: 0 }}>
        <details className="admin-panel" style={{ maxWidth: 820, margin: "0 auto" }}>
          <summary className="panel-head" style={{ cursor: "pointer" }}>
            <h3 style={{ margin: 0 }}>ความเชื่อมโยงบทความ (Content Relations · {initialRelations.length})</h3>
          </summary>
          <div className="panel-body">
            <RelationsManager
              contentId={id}
              initialRelations={initialRelations}
              allContent={allContent}
              addRelation={addContentRelationAction}
              removeRelation={removeContentRelationAction}
            />
          </div>
        </details>
      </section>
    </>
  );
}
