import Link from "next/link";
import { notFound } from "next/navigation";
import { safeContentUrl } from "@/core/content/safe-url";
import { getPublicSections } from "@/core/site/sections";
import { projectStatusLabels } from "@/core/site/sections-schema";

type Props = { params: Promise<{ slug: string }> };

async function projectFor({ params }: Props) {
  const [{ slug }, { portfolio }] = await Promise.all([params, getPublicSections()]);
  return portfolio.published ? portfolio.projects.find((item) => item.slug === slug) : undefined;
}

export async function generateMetadata(props: Props) {
  const project = await projectFor(props);
  return project ? { title: project.title, description: project.summary, alternates: { canonical: `/portfolio/projects/${project.slug}` } } : {};
}

export default async function ProjectPage(props: Props) {
  const project = await projectFor(props);
  if (!project) notFound();

  return <article className="container hub-section project-detail">
    <header className="page-hero"><Link className="text-link" href="/portfolio">← Portfolio</Link><p>{projectStatusLabels[project.status]}</p><h1>{project.title}</h1><p>{project.summary}</p></header>
    <div className="project-copy preserve-lines"><p>{project.description}</p><h2>บทบาทและผลงานที่รับผิดชอบ</h2><p>{project.contribution}</p></div>
    {project.skills.length > 0 && <ul className="skill-list">{project.skills.map((skill, index) => <li key={index} className="tag">{skill}</li>)}</ul>}
    {project.images.length > 0 && <div className="project-gallery">{project.images.map((image) => <figure key={image.url}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Images can come from owner-approved external hosts. */}
      <img src={safeContentUrl(image.url)} alt={image.alt} loading="lazy" />
    </figure>)}</div>}
    {project.links.length > 0 && <nav className="hero-actions" aria-label="ลิงก์ผลงาน">{project.links.map((item) => <a className="secondary-button" key={item.url} href={safeContentUrl(item.url)}>{item.label}</a>)}</nav>}
  </article>;
}
