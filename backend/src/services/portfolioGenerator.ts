import type { StructuredResume } from '../types/portfolio.js';
import { escapeHtml, sanitizeUrl } from '../utils/textUtils.js';

interface NavItem {
  id: string;
  label: string;
}

function getBrandMark(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'PORTFOLIO';
  const first = parts[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (parts.length === 1) return first || 'PORTFOLIO';
  const lastInitial = parts[parts.length - 1][0]?.toUpperCase() || '';
  return `${first}.${lastInitial}`;
}

function renderAboutParagraphs(about: string): string {
  const lines = about
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const bulletLines = lines.filter((l) => l.startsWith('• '));
  const proseLines = lines.filter((l) => !l.startsWith('• '));

  const proseHtml = proseLines
    .map((p) => `<p class="about-paragraph">${escapeHtml(p)}</p>`)
    .join('\n');

  const bulletHtml =
    bulletLines.length > 0
      ? `<ul class="highlight-list">${bulletLines
          .map((b) => `<li>${escapeHtml(b.slice(2))}</li>`)
          .join('')}</ul>`
      : '';

  return `${proseHtml}\n${bulletHtml}`;
}

/**
 * Computes which expected portfolio sections have real data vs were omitted.
 */
export function summarizeSections(profile: StructuredResume): {
  detectedSections: string[];
  omittedSections: string[];
} {
  const checks: Array<{ name: string; present: boolean }> = [
    { name: 'Name & Headline', present: Boolean(profile.name) },
    { name: 'About Me', present: Boolean(profile.about) },
    { name: 'Work Experience & Internships', present: profile.experience.length > 0 },
    { name: 'Projects', present: profile.projects.length > 0 },
    { name: 'Technical & Professional Skills', present: profile.skills.length > 0 },
    { name: 'Education', present: profile.education.length > 0 },
    { name: 'Certifications & Achievements', present: profile.certifications.length > 0 },
    {
      name: 'Contact & Links',
      present: Boolean(
        profile.contact.email ||
          profile.contact.phone ||
          profile.contact.location ||
          profile.contact.links.length > 0,
      ),
    },
  ];

  return {
    detectedSections: checks.filter((c) => c.present).map((c) => c.name),
    omittedSections: checks.filter((c) => !c.present).map((c) => c.name),
  };
}

/**
 * Generates a complete, self-contained, responsive static HTML5 portfolio website
 * strictly from the extracted resume data (no empty sections or fabricated details).
 */
export function generateStaticPortfolioHtml(profile: StructuredResume): string {
  const hasAbout = Boolean(profile.about && profile.about.trim().length > 0);
  const hasExperience = profile.experience.length > 0;
  const hasProjects = profile.projects.length > 0;
  const hasSkills = profile.skills.length > 0;
  const hasEducation = profile.education.length > 0;
  const hasCertifications = profile.certifications.length > 0;
  const hasContact = Boolean(
    profile.contact.email ||
      profile.contact.phone ||
      profile.contact.location ||
      profile.contact.links.length > 0,
  );

  const navItems: NavItem[] = [];
  if (hasAbout) navItems.push({ id: 'about', label: 'About' });
  if (hasExperience) navItems.push({ id: 'experience', label: 'Experience' });
  if (hasProjects) navItems.push({ id: 'projects', label: 'Projects' });
  if (hasSkills) navItems.push({ id: 'skills', label: 'Skills' });
  if (hasEducation) navItems.push({ id: 'education', label: 'Education' });
  if (hasCertifications) navItems.push({ id: 'certifications', label: 'Achievements' });
  if (hasContact) navItems.push({ id: 'contact', label: 'Contact' });

  const safeName = escapeHtml(profile.name);
  const safeHeadline = profile.headline ? escapeHtml(profile.headline) : '';
  const safeBrand = escapeHtml(getBrandMark(profile.name));
  const currentYear = new Date().getFullYear();

  const heroMetaBadges: string[] = [];
  if (profile.contact.location) {
    heroMetaBadges.push(
      `<span class="meta-pill"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>${escapeHtml(profile.contact.location)}</span>`,
    );
  }
  if (profile.contact.email) {
    heroMetaBadges.push(
      `<a class="meta-pill meta-link" href="mailto:${escapeHtml(profile.contact.email)}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>${escapeHtml(profile.contact.email)}</a>`,
    );
  }

  const heroActions: string[] = [];
  if (hasProjects) {
    heroActions.push(`<a href="#projects" class="btn btn-primary" data-scroll="projects">View Projects</a>`);
  } else if (hasExperience) {
    heroActions.push(`<a href="#experience" class="btn btn-primary" data-scroll="experience">View Experience</a>`);
  }
  if (hasContact) {
    heroActions.push(`<a href="#contact" class="btn btn-secondary" data-scroll="contact">Get in Touch</a>`);
  }
  for (const link of profile.contact.links) {
    if (link.platform === 'github' || link.platform === 'linkedin' || link.platform === 'website') {
      const safeUrl = sanitizeUrl(link.url);
      if (safeUrl) {
        heroActions.push(
          `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">${escapeHtml(link.label)} ↗</a>`,
        );
      }
    }
  }

  const aboutSectionHtml = hasAbout
    ? `<section id="about" class="section">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">Profile</span>
            <h2 class="section-title">About Me</h2>
          </div>
          <div class="card about-card">
            ${renderAboutParagraphs(profile.about!)}
          </div>
        </div>
      </section>`
    : '';

  const experienceSectionHtml = hasExperience
    ? `<section id="experience" class="section section-alt">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">Career Journey</span>
            <h2 class="section-title">Work Experience &amp; Internships</h2>
          </div>
          <div class="timeline">
            ${profile.experience
              .map(
                (item) => `<article class="timeline-item">
                  <div class="timeline-dot" aria-hidden="true"></div>
                  <div class="card timeline-card">
                    <div class="card-top">
                      <div>
                        <div class="title-row">
                          <h3 class="item-title">${escapeHtml(item.role)}</h3>
                          ${
                            item.isInternship
                              ? '<span class="badge badge-accent">Internship</span>'
                              : ''
                          }
                        </div>
                        ${
                          item.company
                            ? `<p class="item-subtitle">${escapeHtml(item.company)}${
                                item.location ? ` · ${escapeHtml(item.location)}` : ''
                              }</p>`
                            : item.location
                              ? `<p class="item-subtitle">${escapeHtml(item.location)}</p>`
                              : ''
                        }
                      </div>
                      ${
                        item.period
                          ? `<span class="period-pill">${escapeHtml(item.period)}</span>`
                          : ''
                      }
                    </div>
                    ${
                      item.highlights.length > 0
                        ? `<ul class="highlight-list">${item.highlights
                            .map((h) => `<li>${escapeHtml(h)}</li>`)
                            .join('')}</ul>`
                        : ''
                    }
                  </div>
                </article>`,
              )
              .join('\n')}
          </div>
        </div>
      </section>`
    : '';

  const projectsSectionHtml = hasProjects
    ? `<section id="projects" class="section">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">Selected Work</span>
            <h2 class="section-title">Featured Projects</h2>
          </div>
          <div class="projects-grid">
            ${profile.projects
              .map((project) => {
                const safeProjectLink = project.link ? sanitizeUrl(project.link) : undefined;
                return `<article class="card project-card">
                  <div class="project-top">
                    <div>
                      <h3 class="item-title">${escapeHtml(project.name)}</h3>
                      ${
                        project.period
                          ? `<span class="project-period">${escapeHtml(project.period)}</span>`
                          : ''
                      }
                    </div>
                    ${
                      safeProjectLink
                        ? `<a href="${escapeHtml(safeProjectLink)}" target="_blank" rel="noopener noreferrer" class="external-chip" aria-label="Open ${escapeHtml(project.name)}">
                            <span>View</span>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>
                          </a>`
                        : ''
                    }
                  </div>
                  ${
                    project.description
                      ? `<p class="project-desc">${escapeHtml(project.description)}</p>`
                      : ''
                  }
                  ${
                    project.highlights.length > 0
                      ? `<ul class="highlight-list">${project.highlights
                          .map((h) => `<li>${escapeHtml(h)}</li>`)
                          .join('')}</ul>`
                      : ''
                  }
                  ${
                    project.techStack.length > 0
                      ? `<div class="tag-row">${project.techStack
                          .map((tech) => `<span class="tech-tag">${escapeHtml(tech)}</span>`)
                          .join('')}</div>`
                      : ''
                  }
                </article>`;
              })
              .join('\n')}
          </div>
        </div>
      </section>`
    : '';

  const skillsSectionHtml = hasSkills
    ? `<section id="skills" class="section section-alt">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">Capabilities</span>
            <h2 class="section-title">Technical &amp; Professional Skills</h2>
          </div>
          ${
            profile.skills.length === 1
              ? `<div class="card skills-flat-card">
                  <div class="skill-pill-wrap">
                    ${profile.skills[0].items
                      .map((skill) => `<span class="skill-pill">${escapeHtml(skill)}</span>`)
                      .join('')}
                  </div>
                </div>`
              : `<div class="skills-grid">
                  ${profile.skills
                    .map(
                      (group) => `<div class="card skill-group-card">
                        <h3 class="skill-group-title">${escapeHtml(group.category)}</h3>
                        <div class="skill-pill-wrap">
                          ${group.items
                            .map((skill) => `<span class="skill-pill">${escapeHtml(skill)}</span>`)
                            .join('')}
                        </div>
                      </div>`,
                    )
                    .join('\n')}
                </div>`
          }
        </div>
      </section>`
    : '';

  const educationSectionHtml = hasEducation
    ? `<section id="education" class="section">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">Academic Background</span>
            <h2 class="section-title">Education</h2>
          </div>
          <div class="stack-grid">
            ${profile.education
              .map(
                (edu) => `<article class="card edu-card">
                  <div class="card-top">
                    <div>
                      <h3 class="item-title">${escapeHtml(edu.institution)}</h3>
                      ${
                        edu.degree
                          ? `<p class="item-subtitle">${escapeHtml(edu.degree)}</p>`
                          : ''
                      }
                    </div>
                    <div class="edu-badges">
                      ${
                        edu.period
                          ? `<span class="period-pill">${escapeHtml(edu.period)}</span>`
                          : ''
                      }
                      ${
                        edu.grade
                          ? `<span class="badge badge-neutral">${escapeHtml(edu.grade)}</span>`
                          : ''
                      }
                    </div>
                  </div>
                  ${
                    edu.highlights.length > 0
                      ? `<ul class="highlight-list">${edu.highlights
                          .map((h) => `<li>${escapeHtml(h)}</li>`)
                          .join('')}</ul>`
                      : ''
                  }
                </article>`,
              )
              .join('\n')}
          </div>
        </div>
      </section>`
    : '';

  const certificationsSectionHtml = hasCertifications
    ? `<section id="certifications" class="section section-alt">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">Recognition</span>
            <h2 class="section-title">Certifications &amp; Achievements</h2>
          </div>
          <div class="certs-grid">
            ${profile.certifications
              .map((cert) => {
                const safeCertLink = cert.link ? sanitizeUrl(cert.link) : undefined;
                return `<article class="card cert-card">
                  <div class="cert-meta-row">
                    <span class="badge ${
                      cert.type === 'achievement' ? 'badge-gold' : 'badge-accent'
                    }">${cert.type === 'achievement' ? 'Achievement' : 'Certification'}</span>
                    ${cert.date ? `<span class="cert-date">${escapeHtml(cert.date)}</span>` : ''}
                  </div>
                  <h3 class="cert-title">${
                    safeCertLink
                      ? `<a href="${escapeHtml(safeCertLink)}" target="_blank" rel="noopener noreferrer">${escapeHtml(cert.title)} ↗</a>`
                      : escapeHtml(cert.title)
                  }</h3>
                  ${
                    cert.issuer
                      ? `<p class="cert-issuer">${escapeHtml(cert.issuer)}</p>`
                      : ''
                  }
                </article>`;
              })
              .join('\n')}
          </div>
        </div>
      </section>`
    : '';

  const contactItemsHtml: string[] = [];
  if (profile.contact.email) {
    contactItemsHtml.push(
      `<a href="mailto:${escapeHtml(profile.contact.email)}" class="contact-tile">
        <span class="contact-label">Email</span>
        <span class="contact-value">${escapeHtml(profile.contact.email)}</span>
      </a>`,
    );
  }
  if (profile.contact.phone) {
    const telHref = profile.contact.phone.replace(/[^\d+]/g, '');
    contactItemsHtml.push(
      `<a href="tel:${escapeHtml(telHref)}" class="contact-tile">
        <span class="contact-label">Phone</span>
        <span class="contact-value">${escapeHtml(profile.contact.phone)}</span>
      </a>`,
    );
  }
  if (profile.contact.location) {
    contactItemsHtml.push(
      `<div class="contact-tile">
        <span class="contact-label">Location</span>
        <span class="contact-value">${escapeHtml(profile.contact.location)}</span>
      </div>`,
    );
  }
  for (const link of profile.contact.links) {
    if (link.platform === 'email') continue;
    const safeUrl = sanitizeUrl(link.url);
    if (!safeUrl) continue;
    const labelTitle =
      link.platform === 'github'
        ? 'GitHub'
        : link.platform === 'linkedin'
          ? 'LinkedIn'
          : 'Website';
    contactItemsHtml.push(
      `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="contact-tile">
        <span class="contact-label">${labelTitle}</span>
        <span class="contact-value">${escapeHtml(safeUrl.replace(/^https?:\/\/(www\.)?/, ''))} ↗</span>
      </a>`,
    );
  }

  const contactSectionHtml = hasContact
    ? `<section id="contact" class="section">
        <div class="container">
          <div class="contact-panel">
            <div class="section-header" style="margin-bottom: 1.5rem;">
              <span class="section-eyebrow">Connect</span>
              <h2 class="section-title">Contact &amp; Links</h2>
            </div>
            <div class="contact-grid">
              ${contactItemsHtml.join('\n')}
            </div>
          </div>
        </div>
      </section>`
    : '';

  return `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName}${safeHeadline ? ` — ${safeHeadline}` : ' — Portfolio'}</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230b1633'/%3E%3Ctext x='16' y='21' text-anchor='middle' font-family='sans-serif' font-weight='700' font-size='14' fill='%23ffffff'%3EP%3C/text%3E%3C/svg%3E" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #f8fafc;
      --bg-alt: #f1f5f9;
      --surface: #ffffff;
      --text: #0f172a;
      --text-muted: #475569;
      --border: #e2e8f0;
      --hero-bg: linear-gradient(135deg, #0b1633 0%, #162b5c 55%, #1d4ed8 100%);
      --hero-text: #f8fafc;
      --hero-muted: #cbd5e1;
      --accent: #2563eb;
      --accent-soft: #eff6ff;
      --accent-text: #1d4ed8;
      --gold-soft: #fef3c7;
      --gold-text: #b45309;
      --shadow: 0 1px 3px rgba(15, 23, 42, 0.06), 0 8px 24px rgba(15, 23, 42, 0.04);
      --radius: 14px;
    }

    html[data-theme="dark"] {
      --bg: #0b1120;
      --bg-alt: #0f172a;
      --surface: #111c33;
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --border: #1e293b;
      --hero-bg: linear-gradient(135deg, #050a18 0%, #0d1d42 60%, #1e3a8a 100%);
      --hero-text: #f8fafc;
      --hero-muted: #cbd5e1;
      --accent: #60a5fa;
      --accent-soft: rgba(59, 130, 246, 0.14);
      --accent-text: #93c5fd;
      --gold-soft: rgba(245, 158, 11, 0.15);
      --gold-text: #fcd34d;
      --shadow: 0 4px 20px rgba(0, 0, 0, 0.28);
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    html {
      scroll-behavior: smooth;
    }

    body {
      margin: 0;
      font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.65;
      -webkit-font-smoothing: antialiased;
      transition: background-color 0.2s ease, color 0.2s ease;
    }

    h1, h2, h3, .brand {
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      margin: 0;
      letter-spacing: -0.02em;
    }

    a {
      color: inherit;
      text-decoration: none;
    }

    .container {
      width: 100%;
      max-width: 1040px;
      margin: 0 auto;
      padding: 0 1.5rem;
    }

    /* Navigation */
    .navbar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(11, 22, 51, 0.92);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }

    .nav-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 64px;
      gap: 1rem;
    }

    .brand {
      font-weight: 800;
      font-size: 1rem;
      letter-spacing: 0.06em;
      color: #ffffff;
      white-space: nowrap;
    }

    .nav-right {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .nav-links {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .nav-links a {
      display: inline-block;
      padding: 0.45rem 0.75rem;
      font-size: 0.875rem;
      font-weight: 500;
      color: rgba(248, 250, 252, 0.84);
      border-radius: 8px;
      transition: background-color 0.15s ease, color 0.15s ease;
    }

    .nav-links a:hover {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
    }

    .icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
      border-radius: 9px;
      cursor: pointer;
      transition: background-color 0.15s ease;
    }

    .icon-btn:hover {
      background: rgba(255, 255, 255, 0.18);
    }

    .menu-toggle {
      display: none;
    }

    .mobile-menu {
      display: none;
      flex-direction: column;
      gap: 0.25rem;
      padding: 0.5rem 1.5rem 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }

    .mobile-menu.open {
      display: flex;
    }

    .mobile-menu a {
      padding: 0.55rem 0.75rem;
      border-radius: 8px;
      font-size: 0.925rem;
      color: #f8fafc;
    }

    .mobile-menu a:hover {
      background: rgba(255, 255, 255, 0.12);
    }

    /* Hero */
    .hero {
      background: var(--hero-bg);
      color: var(--hero-text);
      padding: 4.5rem 0 4rem;
      position: relative;
      overflow: hidden;
    }

    .hero::after {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 85% 20%, rgba(96, 165, 250, 0.2), transparent 45%);
      pointer-events: none;
    }

    .hero-content {
      position: relative;
      z-index: 1;
      max-width: 780px;
    }

    .hero-greeting {
      display: inline-block;
      font-size: 0.95rem;
      font-weight: 600;
      color: #93c5fd;
      margin-bottom: 0.65rem;
      letter-spacing: 0.02em;
    }

    .hero-name {
      font-size: clamp(2.25rem, 5vw, 3.5rem);
      font-weight: 800;
      line-height: 1.1;
      margin-bottom: 0.85rem;
    }

    .hero-headline {
      font-size: clamp(1.125rem, 2.5vw, 1.45rem);
      font-weight: 500;
      color: var(--hero-muted);
      margin: 0 0 1.4rem;
      max-width: 60ch;
    }

    .meta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin-bottom: 1.75rem;
    }

    .meta-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.85rem;
      color: #e2e8f0;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.16);
      padding: 0.35rem 0.75rem;
      border-radius: 999px;
    }

    .meta-link:hover {
      background: rgba(255, 255, 255, 0.18);
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      padding: 0.7rem 1.25rem;
      border-radius: 10px;
      font-size: 0.9rem;
      font-weight: 600;
      transition: transform 0.15s ease, background-color 0.15s ease, border-color 0.15s ease;
    }

    .btn:hover {
      transform: translateY(-1px);
    }

    .btn-primary {
      background: #ffffff;
      color: #0f172a;
    }

    .btn-primary:hover {
      background: #f1f5f9;
    }

    .btn-secondary {
      background: rgba(255, 255, 255, 0.14);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.24);
    }

    .btn-secondary:hover {
      background: rgba(255, 255, 255, 0.22);
    }

    .btn-ghost {
      background: transparent;
      color: #e2e8f0;
      border: 1px solid rgba(255, 255, 255, 0.2);
    }

    .btn-ghost:hover {
      background: rgba(255, 255, 255, 0.1);
    }

    /* Sections */
    .section {
      padding: 4rem 0;
      scroll-margin-top: 68px;
    }

    .section-alt {
      background-color: var(--bg-alt);
    }

    .section-header {
      margin-bottom: 2rem;
    }

    .section-eyebrow {
      display: block;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.75rem;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--accent);
      margin-bottom: 0.35rem;
    }

    .section-title {
      font-size: clamp(1.5rem, 3vw, 1.95rem);
      font-weight: 800;
      color: var(--text);
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.5rem;
      box-shadow: var(--shadow);
    }

    .about-card {
      font-size: 1.02rem;
      color: var(--text-muted);
    }

    .about-paragraph {
      margin: 0 0 0.85rem;
      max-width: 75ch;
    }

    .about-paragraph:last-child {
      margin-bottom: 0;
    }

    /* Experience Timeline */
    .timeline {
      position: relative;
      padding-left: 1.75rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .timeline::before {
      content: '';
      position: absolute;
      left: 7px;
      top: 12px;
      bottom: 12px;
      width: 2px;
      background: var(--border);
    }

    .timeline-item {
      position: relative;
    }

    .timeline-dot {
      position: absolute;
      left: -1.75rem;
      top: 1.4rem;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--surface);
      border: 3px solid var(--accent);
    }

    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .title-row {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      flex-wrap: wrap;
    }

    .item-title {
      font-size: 1.125rem;
      font-weight: 700;
      color: var(--text);
    }

    .item-subtitle {
      margin: 0.25rem 0 0;
      font-size: 0.95rem;
      font-weight: 500;
      color: var(--text-muted);
    }

    .period-pill {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.78rem;
      color: var(--text-muted);
      background: var(--bg-alt);
      border: 1px solid var(--border);
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      white-space: nowrap;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      font-size: 0.72rem;
      font-weight: 600;
      padding: 0.2rem 0.6rem;
      border-radius: 999px;
      letter-spacing: 0.02em;
    }

    .badge-accent {
      background: var(--accent-soft);
      color: var(--accent-text);
    }

    .badge-gold {
      background: var(--gold-soft);
      color: var(--gold-text);
    }

    .badge-neutral {
      background: var(--bg-alt);
      color: var(--text);
      border: 1px solid var(--border);
    }

    .highlight-list {
      margin: 0.9rem 0 0;
      padding-left: 1.2rem;
      color: var(--text-muted);
      font-size: 0.94rem;
    }

    .highlight-list li + li {
      margin-top: 0.4rem;
    }

    /* Projects */
    .projects-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.25rem;
    }

    .project-card {
      display: flex;
      flex-direction: column;
      height: 100%;
      transition: transform 0.18s ease, border-color 0.18s ease;
    }

    .project-card:hover {
      transform: translateY(-2px);
      border-color: var(--accent);
    }

    .project-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.75rem;
    }

    .project-period {
      display: inline-block;
      margin-top: 0.2rem;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.76rem;
      color: var(--text-muted);
    }

    .external-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      font-size: 0.78rem;
      font-weight: 600;
      padding: 0.3rem 0.65rem;
      border-radius: 8px;
      background: var(--accent-soft);
      color: var(--accent-text);
      flex-shrink: 0;
    }

    .external-chip:hover {
      opacity: 0.88;
    }

    .project-desc {
      margin: 0.75rem 0 0;
      font-size: 0.94rem;
      color: var(--text-muted);
    }

    .tag-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-top: auto;
      padding-top: 1.1rem;
    }

    .tech-tag {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.74rem;
      font-weight: 500;
      padding: 0.25rem 0.6rem;
      border-radius: 6px;
      background: var(--bg-alt);
      color: var(--text);
      border: 1px solid var(--border);
    }

    /* Skills */
    .skills-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.25rem;
    }

    .skill-group-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: var(--text);
      margin-bottom: 0.85rem;
    }

    .skill-pill-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .skill-pill {
      font-size: 0.86rem;
      font-weight: 500;
      padding: 0.4rem 0.85rem;
      border-radius: 9px;
      background: var(--accent-soft);
      color: var(--accent-text);
    }

    /* Education & Certs */
    .stack-grid {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .edu-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      align-items: center;
    }

    .certs-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
    }

    .cert-meta-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.65rem;
    }

    .cert-date {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.76rem;
      color: var(--text-muted);
    }

    .cert-title {
      font-size: 1rem;
      font-weight: 700;
      line-height: 1.4;
      color: var(--text);
    }

    .cert-title a:hover {
      color: var(--accent);
    }

    .cert-issuer {
      margin: 0.35rem 0 0;
      font-size: 0.88rem;
      color: var(--text-muted);
    }

    /* Contact */
    .contact-panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 2rem;
      box-shadow: var(--shadow);
    }

    .contact-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 0.9rem;
    }

    .contact-tile {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      padding: 1rem 1.1rem;
      border-radius: 12px;
      background: var(--bg-alt);
      border: 1px solid var(--border);
      transition: border-color 0.15s ease, transform 0.15s ease;
    }

    a.contact-tile:hover {
      border-color: var(--accent);
      transform: translateY(-1px);
    }

    .contact-label {
      font-size: 0.74rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }

    .contact-value {
      font-size: 0.92rem;
      font-weight: 600;
      color: var(--text);
      word-break: break-word;
    }

    /* Footer */
    .footer {
      border-top: 1px solid var(--border);
      padding: 2rem 0;
      text-align: center;
      font-size: 0.85rem;
      color: var(--text-muted);
    }

    @media (max-width: 768px) {
      .nav-links {
        display: none;
      }
      .menu-toggle {
        display: inline-flex;
      }
      .hero {
        padding: 3.25rem 0 3rem;
      }
      .section {
        padding: 3rem 0;
      }
      .projects-grid,
      .skills-grid,
      .certs-grid {
        grid-template-columns: 1fr;
      }
      .contact-panel {
        padding: 1.35rem;
      }
    }

    @media print {
      .navbar, .icon-btn, .hero-actions {
        display: none !important;
      }
      .section {
        padding: 1.5rem 0;
      }
      .card {
        box-shadow: none;
        break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  <header class="navbar">
    <div class="container nav-inner">
      <a href="#top" class="brand" data-scroll="top">${safeBrand}</a>
      <div class="nav-right">
        ${
          navItems.length > 0
            ? `<ul class="nav-links">
                ${navItems
                  .map(
                    (item) =>
                      `<li><a href="#${item.id}" data-scroll="${item.id}">${escapeHtml(item.label)}</a></li>`,
                  )
                  .join('')}
              </ul>`
            : ''
        }
        <button id="themeToggle" class="icon-btn" type="button" aria-label="Toggle color theme" title="Toggle color theme">
          <svg id="themeIcon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
        </button>
        ${
          navItems.length > 0
            ? `<button id="menuToggle" class="icon-btn menu-toggle" type="button" aria-label="Open navigation menu" aria-expanded="false">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
              </button>`
            : ''
        }
      </div>
    </div>
    ${
      navItems.length > 0
        ? `<nav id="mobileMenu" class="mobile-menu" aria-label="Mobile Navigation">
            ${navItems
              .map(
                (item) =>
                  `<a href="#${item.id}" data-scroll="${item.id}">${escapeHtml(item.label)}</a>`,
              )
              .join('')}
          </nav>`
        : ''
    }
  </header>

  <main id="top">
    <section class="hero">
      <div class="container hero-content">
        <span class="hero-greeting">Hello, I'm</span>
        <h1 class="hero-name">${safeName}.</h1>
        ${safeHeadline ? `<p class="hero-headline">${safeHeadline}</p>` : ''}
        ${heroMetaBadges.length > 0 ? `<div class="meta-row">${heroMetaBadges.join('')}</div>` : ''}
        ${heroActions.length > 0 ? `<div class="hero-actions">${heroActions.join('')}</div>` : ''}
      </div>
    </section>

    ${aboutSectionHtml}
    ${experienceSectionHtml}
    ${projectsSectionHtml}
    ${skillsSectionHtml}
    ${educationSectionHtml}
    ${certificationsSectionHtml}
    ${contactSectionHtml}
  </main>

  <footer class="footer">
    <div class="container">
      <p style="margin: 0;">&copy; ${currentYear} ${safeName}. Built from resume data.</p>
    </div>
  </footer>

  <script>
    (function () {
      var html = document.documentElement;
      var themeBtn = document.getElementById('themeToggle');
      var themeIcon = document.getElementById('themeIcon');
      var sunSvg = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>';
      var moonSvg = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';

      if (themeBtn && themeIcon) {
        themeBtn.addEventListener('click', function () {
          var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
          html.setAttribute('data-theme', next);
          themeIcon.innerHTML = next === 'dark' ? sunSvg : moonSvg;
        });
      }

      var menuBtn = document.getElementById('menuToggle');
      var mobileMenu = document.getElementById('mobileMenu');
      if (menuBtn && mobileMenu) {
        menuBtn.addEventListener('click', function () {
          var isOpen = mobileMenu.classList.toggle('open');
          menuBtn.setAttribute('aria-expanded', String(isOpen));
        });
      }

      document.querySelectorAll('[data-scroll]').forEach(function (link) {
        link.addEventListener('click', function (e) {
          var targetId = link.getAttribute('data-scroll');
          var el = targetId ? document.getElementById(targetId) : null;
          if (el) {
            e.preventDefault();
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (mobileMenu) {
              mobileMenu.classList.remove('open');
              if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
            }
          }
        });
      });
    })();
  </script>
</body>
</html>`;
}
