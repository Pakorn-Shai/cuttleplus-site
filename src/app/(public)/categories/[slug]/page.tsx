import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KnowledgeCard } from "@/components/public/knowledge-card";
import { LibraryView } from "@/components/public/library-view";
import { contentRepository } from "@/core/content/repository";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const categories = await contentRepository.listCategories();
  const category = categories.find((item) => item.slug === slug);
  if (!category) return { title: "ไม่พบหมวดหมู่" };
  return {
    title: `${category.name} — หมวดหมู่`,
    description: `รวมบทความและบันทึกความรู้ในหมวด ${category.name}`,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const slug = (await params).slug;
  const [categories, allContent] = await Promise.all([
    contentRepository.listCategories(),
    contentRepository.listPublic(),
  ]);
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();
  const contents = allContent.filter((content) => content.category.slug === slug);
  const featuredContents = contents.filter((c) => c.featured);
  const otherContents = contents.filter((c) => !c.featured);

  return (
    <div className="container">
      <header className="page-hero">
        <p className="eyebrow">Category</p>
        <h1>{category.name}</h1>
        <p>บทความและบันทึกทั้งหมดในหมวด {category.name} ({contents.length} รายการ)</p>
      </header>
      {featuredContents.length > 0 && (
        <section className="category-featured">
          <h2 className="section-head"><span>เนื้อหาเด่น</span></h2>
          <div className="content-grid">
            {featuredContents.map((content) => <KnowledgeCard content={content} key={content.id} />)}
          </div>
        </section>
      )}
      {otherContents.length > 0 ? (
        <LibraryView contents={otherContents} preFiltered />
      ) : contents.length === 0 ? (
        <div className="empty-state">
          <h2>ยังไม่มีบทความ Public</h2>
          <p>เนื้อหาใหม่ในหมวดนี้จะปรากฏที่นี่หลังเผยแพร่</p>
        </div>
      ) : null}
    </div>
  );
}