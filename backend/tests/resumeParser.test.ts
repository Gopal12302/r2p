import { describe, expect, it } from 'vitest';
import { parseExtractedResume } from '../src/services/resumeParser.js';
import type { ExtractedDocument, ExtractedLine } from '../src/types/portfolio.js';

function makeLine(
  text: string,
  opts: Partial<ExtractedLine> = {},
): ExtractedLine {
  return {
    text,
    fontSize: opts.fontSize ?? 10,
    isBold: opts.isBold ?? false,
    isItalic: opts.isItalic ?? false,
    page: opts.page ?? 1,
    topY: opts.topY ?? 100,
    x: opts.x ?? 48,
    column: opts.column ?? 'single',
    links: opts.links ?? [],
  };
}

describe('parseExtractedResume', () => {
  it('extracts all standard portfolio sections accurately without fabricating fields', () => {
    const lines: ExtractedLine[] = [
      makeLine('Alex Sharma', { fontSize: 22, isBold: true, topY: 40 }),
      makeLine('Full Stack Developer', { fontSize: 12, topY: 66 }),
      makeLine(
        'Bengaluru, India | alex@example.com | +91 98765 43210 | linkedin.com/in/alexsharma | github.com/alexsharma',
        { fontSize: 9.5, topY: 85 },
      ),
      makeLine('ABOUT ME', { fontSize: 11, isBold: true, topY: 110 }),
      makeLine('Building fast, accessible full stack web products.', { topY: 128 }),
      makeLine('EXPERIENCE', { fontSize: 11, isBold: true, topY: 160 }),
      makeLine('Software Engineering Intern — FinStack Labs', { isBold: true, topY: 180 }),
      makeLine('Jan 2024 – May 2024 | Remote', { topY: 196 }),
      makeLine('• Built invoice APIs with Python and React.', { topY: 212 }),
      makeLine('PROJECTS', { fontSize: 11, isBold: true, topY: 245 }),
      makeLine('Analytics Dashboard | React, TypeScript, PostgreSQL', {
        isBold: true,
        topY: 265,
        links: [
          {
            url: 'https://github.com/alexsharma/analytics',
            label: 'Analytics Dashboard',
            page: 1,
            topY: 265,
            x: 48,
          },
        ],
      }),
      makeLine('• Cohort metrics workspace with SQL query builder.', { topY: 282 }),
      makeLine('TECHNICAL SKILLS', { fontSize: 11, isBold: true, topY: 315 }),
      makeLine('Languages: TypeScript, Python, SQL', { topY: 332 }),
      makeLine('EDUCATION', { fontSize: 11, isBold: true, topY: 365 }),
      makeLine('NIT Karnataka', { isBold: true, topY: 384 }),
      makeLine('B.Tech in Computer Science | 2020 – 2024 | CGPA: 8.9/10', { topY: 400 }),
      makeLine('CERTIFICATIONS & ACHIEVEMENTS', { fontSize: 11, isBold: true, topY: 430 }),
      makeLine('• AWS Certified Developer — Amazon Web Services (2024)', { topY: 448 }),
      makeLine('• 1st Place Winner – National Hackathon (2023)', { topY: 465 }),
    ];

    const doc: ExtractedDocument = {
      pageCount: 1,
      layoutMode: 'single-column',
      medianFontSize: 10,
      lines,
      links: [],
      fullText: lines.map((l) => l.text).join('\n'),
    };

    const parsed = parseExtractedResume(doc);

    expect(parsed.name).toBe('Alex Sharma');
    expect(parsed.headline).toBe('Full Stack Developer');
    expect(parsed.about).toBe('Building fast, accessible full stack web products.');
    expect(parsed.contact.email).toBe('alex@example.com');
    expect(parsed.contact.phone).toBe('+91 98765 43210');
    expect(parsed.contact.location).toBe('Bengaluru, India');
    expect(parsed.contact.github).toBe('https://github.com/alexsharma');
    expect(parsed.contact.linkedin).toBe('https://linkedin.com/in/alexsharma');

    expect(parsed.experience).toHaveLength(1);
    expect(parsed.experience[0]).toMatchObject({
      role: 'Software Engineering Intern',
      company: 'FinStack Labs',
      period: 'Jan 2024 – May 2024',
      location: 'Remote',
      isInternship: true,
    });
    expect(parsed.experience[0].highlights).toEqual([
      'Built invoice APIs with Python and React.',
    ]);

    expect(parsed.projects).toHaveLength(1);
    expect(parsed.projects[0]).toMatchObject({
      name: 'Analytics Dashboard',
      techStack: ['React', 'TypeScript', 'PostgreSQL'],
      link: 'https://github.com/alexsharma/analytics',
    });

    expect(parsed.skills).toEqual([
      { category: 'Languages', items: ['TypeScript', 'Python', 'SQL'] },
    ]);

    expect(parsed.education).toHaveLength(1);
    expect(parsed.education[0]).toMatchObject({
      institution: 'NIT Karnataka',
      degree: 'B.Tech in Computer Science',
      period: '2020 – 2024',
      grade: 'CGPA: 8.9/10',
    });

    expect(parsed.certifications).toHaveLength(2);
    expect(parsed.certifications[0].type).toBe('certification');
    expect(parsed.certifications[1].type).toBe('achievement');
  });

  it('leaves absent sections empty without inventing placeholder details', () => {
    const lines: ExtractedLine[] = [
      makeLine('Rohan Verma', { fontSize: 20, isBold: true, topY: 45 }),
      makeLine('rohan@example.com', { topY: 70 }),
      makeLine('SKILLS', { fontSize: 11, isBold: true, topY: 110 }),
      makeLine('Java, React, SQL', { topY: 128 }),
    ];

    const doc: ExtractedDocument = {
      pageCount: 1,
      layoutMode: 'single-column',
      medianFontSize: 10,
      lines,
      links: [],
      fullText: lines.map((l) => l.text).join('\n'),
    };

    const parsed = parseExtractedResume(doc);

    expect(parsed.name).toBe('Rohan Verma');
    expect(parsed.headline).toBeUndefined();
    expect(parsed.about).toBeUndefined();
    expect(parsed.experience).toEqual([]);
    expect(parsed.projects).toEqual([]);
    expect(parsed.education).toEqual([]);
    expect(parsed.certifications).toEqual([]);
    expect(parsed.skills).toEqual([
      { category: 'Technical Skills', items: ['Java', 'React', 'SQL'] },
    ]);
  });
});
