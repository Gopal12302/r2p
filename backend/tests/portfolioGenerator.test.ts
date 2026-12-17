import { describe, expect, it } from 'vitest';
import {
  generateStaticPortfolioHtml,
  summarizeSections,
} from '../src/services/portfolioGenerator.js';
import type { StructuredResume } from '../src/types/portfolio.js';

describe('generateStaticPortfolioHtml', () => {
  it('omits empty sections from both HTML body and navigation bar', () => {
    const minimalProfile: StructuredResume = {
      name: 'Rohan Verma',
      contact: {
        email: 'rohan@example.com',
        links: [{ label: 'rohan@example.com', url: 'mailto:rohan@example.com', platform: 'email' }],
      },
      skills: [{ category: 'Technical Skills', items: ['TypeScript', 'React'] }],
      experience: [],
      projects: [],
      education: [
        {
          institution: 'Pune Institute of Computer Technology',
          degree: 'B.E. Information Technology',
          period: '2022 – 2026',
          highlights: [],
        },
      ],
      certifications: [],
    };

    const html = generateStaticPortfolioHtml(minimalProfile);
    const summary = summarizeSections(minimalProfile);

    expect(html).toContain('Rohan Verma.');
    expect(html).toContain('id="skills"');
    expect(html).toContain('id="education"');
    expect(html).toContain('id="contact"');

    // Missing sections must not render empty boxes or nav items
    expect(html).not.toContain('id="about"');
    expect(html).not.toContain('id="experience"');
    expect(html).not.toContain('id="projects"');
    expect(html).not.toContain('id="certifications"');
    expect(html).not.toContain('data-scroll="experience"');

    expect(summary.omittedSections).toContain('About Me');
    expect(summary.omittedSections).toContain('Work Experience & Internships');
    expect(summary.omittedSections).toContain('Projects');
    expect(summary.omittedSections).toContain('Certifications & Achievements');
  });

  it('escapes HTML and rejects unsafe javascript: URLs', () => {
    const untrustedProfile: StructuredResume = {
      name: 'Test <script>alert(1)</script> User',
      headline: 'Security & "Web" Engineer',
      about: 'Focus on <img src=x onerror=alert(1)> hardening.',
      contact: {
        links: [
          {
            label: 'Bad Link',
            url: 'javascript:alert(1)',
            platform: 'website',
          },
        ],
      },
      skills: [],
      experience: [],
      projects: [
        {
          name: 'Safe Project',
          techStack: ['<b>Node</b>'],
          link: 'javascript:alert(2)',
          highlights: [],
        },
      ],
      education: [],
      certifications: [],
    };

    const html = generateStaticPortfolioHtml(untrustedProfile);

    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
    expect(html).not.toContain('javascript:alert');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;b&gt;Node&lt;/b&gt;');
  });
});
