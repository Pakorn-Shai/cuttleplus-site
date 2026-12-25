import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { PrintResumeButton } from "@/components/public/print-resume-button";
import { getPortfolioProfile, listPublicPortfolioProjects } from "@/core/portfolio/service";

export const metadata: Metadata = {
  title: "Resume — เรซูเม่ออนไลน์",
  description: "ประวัติการทำงาน การศึกษา ทักษะ และผลงาน พร้อมดาวน์โหลดหรือพิมพ์เป็น PDF",
};

export default async function ResumePage() {
  const [profile, projects] = await Promise.all([
    getPortfolioProfile(),
    listPublicPortfolioProjects(),
  ]);

  return (
    <div className="container resume-sheet-wrap">
      <div className="resume-toolbar no-print">
        <Link className="text-link" href={"/portfolio" as Route}>← กลับไป Portfolio</Link>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {profile.resumePdfUrl && (
            <a className="primary-button" href={profile.resumePdfUrl} target="_blank" rel="noopener noreferrer">
              <Download size={15} /> ดาวน์โหลด PDF
            </a>
          )}
          <PrintResumeButton />
        </div>
      </div>

      <article className="resume-paper">
        <header className="resume-paper-head">
          <h1>{profile.fullName}</h1>
          <p className="resume-paper-headline">{profile.headline}</p>
          <p className="muted">
            {[profile.location, profile.contactEmail, profile.githubUrl, profile.linkedinUrl].filter(Boolean).join(" · ")}
          </p>
          <p style={{ marginTop: 14 }}>{profile.summary}</p>
        </header>

        <section className="resume-paper-section">
          <h2>Work Experience</h2>
          {profile.experiences.map((exp, idx) => (
            <div className="resume-paper-item" key={`${exp.company}-${idx}`}>
              <div className="resume-timeline-head">
                <strong>{exp.role} — {exp.company}</strong>
                <span className="muted">{exp.period}</span>
              </div>
              <p>{exp.summary}</p>
              {exp.highlights.length > 0 && (
                <ul>
                  {exp.highlights.map((h) => <li key={h}>{h}</li>)}
                </ul>
              )}
            </div>
          ))}
        </section>

        <section className="resume-paper-section">
          <h2>Skills</h2>
          {profile.skillGroups.map((sg) => (
            <p key={sg.group}>
              <strong>{sg.group}:</strong> {sg.items.join(", ")}
            </p>
          ))}
        </section>

        {projects.length > 0 && (
          <section className="resume-paper-section">
            <h2>Selected Projects</h2>
            {projects.slice(0, 6).map((p) => (
              <div className="resume-paper-item" key={p.id}>
                <strong>{p.title}</strong> <span className="muted">({p.category})</span>
                <p>{p.summary}</p>
              </div>
            ))}
          </section>
        )}

        <section className="resume-paper-section">
          <h2>Education &amp; Certificates</h2>
          {profile.education.map((edu, idx) => (
            <p key={`${edu.institution}-${idx}`}>
              <strong>{edu.degree}</strong> · {edu.institution} ({edu.period})
            </p>
          ))}
          {profile.certificates.map((cert, idx) => (
            <p key={`${cert.name}-${idx}`}>
              {cert.name} — {cert.issuer} ({cert.year})
            </p>
          ))}
        </section>
      </article>
    </div>
  );
}
