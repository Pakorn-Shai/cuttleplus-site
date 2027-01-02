import type { Metadata } from "next";
import { FolderOpen } from "lucide-react";
import type { CSSProperties } from "react";
import { CardListView } from "@/components/public/card-list-view";
import { contentRepository } from "@/core/content/repository";

export const metadata: Metadata = {
  title: "หมวดหมู่ทั้งหมด",
  description: "สำรวจบทความและคลังความรู้แยกตามหมวดหมู่หลัก",
  alternates: { canonical: "/categories" },
};

export default async function CategoriesPage() {
  const [contents, categories] = await Promise.all([
    contentRepository.listPublic(),
    contentRepository.listCategories(),
  ]);
  const countByCategory = new Map<string, number>();
  for (const item of contents) {
    countByCategory.set(item.category.slug, (countByCategory.get(item.category.slug) ?? 0) + 1);
  }
  const items = categories
    .filter((category) => (countByCategory.get(category.slug) ?? 0) > 0)
    .map((category) => ({
      key: category.slug,
      href: `/categories/${category.slug}`,
      icon: <FolderOpen size={20} aria-hidden="true" />,
      title: category.name,
      subtitle: `${countByCategory.get(category.slug) ?? 0} บทความ`,
      style: { "--category": category.color } as CSSProperties,
    }));

  return (
    <div className="container">
      <header className="page-hero">
        <p className="eyebrow">Browse Topics</p>
        <h1>หมวดหมู่ทั้งหมด</h1>
        <p>เริ่มสำรวจความรู้จากหัวข้อหลักที่ใช้จัดระเบียบเนื้อหา</p>
      </header>
      <CardListView items={items} storageKey="kh-categories-view" />
    </div>
  );
}