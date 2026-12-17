import PDFDocument from 'pdfkit';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

function buildPdfBuffer(drawFn: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    drawFn(doc);
    doc.end();
  });
}

describe('Portfolio API End-to-End', () => {
  const app = createApp();

  it('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.parserMode).toBe('deterministic');
  });

  it('POST /api/portfolio/generate transforms a single-column PDF resume end-to-end', async () => {
    const pdfBuffer = await buildPdfBuffer((doc) => {
      doc.font('Helvetica-Bold').fontSize(22).text('Jane Doe');
      doc.font('Helvetica').fontSize(12).text('Backend Software Engineer');
      doc.fontSize(10).text('jane.doe@example.com | github.com/janedoe | Austin, TX');
      doc.moveDown();
      doc.font('Helvetica-Bold').fontSize(12).text('EXPERIENCE');
      doc.font('Helvetica-Bold').fontSize(10).text('Software Engineer — CloudCore');
      doc.font('Helvetica').text('Jan 2023 – Present');
      doc.text('• Designed distributed job queues in TypeScript and Redis.');
      doc.moveDown();
      doc.font('Helvetica-Bold').fontSize(12).text('SKILLS');
      doc.font('Helvetica').fontSize(10).text('TypeScript, Node.js, PostgreSQL, Redis, Docker');
    });

    const res = await request(app)
      .post('/api/portfolio/generate')
      .attach('resume', pdfBuffer, 'jane-doe.pdf');

    expect(res.status).toBe(200);
    expect(res.body.profile.name).toBe('Jane Doe');
    expect(res.body.profile.headline).toBe('Backend Software Engineer');
    expect(res.body.profile.contact.email).toBe('jane.doe@example.com');
    expect(res.body.profile.experience).toHaveLength(1);
    expect(res.body.profile.skills[0].items).toContain('TypeScript');
    expect(res.body.portfolioHtml).toContain('<!DOCTYPE html>');
    expect(res.body.portfolioHtml).toContain('Jane Doe.');
    expect(res.body.portfolioHtml).not.toContain('id="projects"');
    expect(res.body.metadata.layoutMode).toBe('single-column');
  });

  it('handles two-column PDF resumes cleanly without interleaving columns', async () => {
    const pdfBuffer = await buildPdfBuffer((doc) => {
      doc.font('Helvetica-Bold').fontSize(20).text('Priya Nair', 42, 40);
      doc.font('Helvetica').fontSize(11).text('Data Engineer', 42, 66);

      // Left column
      doc.font('Helvetica-Bold').fontSize(11).text('SKILLS', 42, 110, { width: 150 });
      doc.font('Helvetica').fontSize(9.5).text('Python, SQL, Apache Kafka, Docker, GCP', 42, 128, { width: 150 });
      doc.font('Helvetica-Bold').fontSize(11).text('EDUCATION', 42, 180, { width: 150 });
      doc.font('Helvetica').fontSize(9.5).text('IIIT Hyderabad', 42, 198, { width: 150 });
      doc.text('M.Tech Data Science | 2021 – 2023', 42, 212, { width: 150 });

      // Right column
      doc.font('Helvetica-Bold').fontSize(11).text('PROJECTS', 230, 110, { width: 310 });
      doc.font('Helvetica-Bold').fontSize(10).text('Telemetry Pipeline | Go, Kafka', 230, 128, {
        width: 310,
        link: 'https://github.com/priya/telemetry',
      });
      doc.font('Helvetica').fontSize(9.5).text('• Processed 450M daily telemetry events with sub-second latency.', 230, 144, {
        width: 310,
      });
    });

    const res = await request(app)
      .post('/api/portfolio/generate')
      .attach('resume', pdfBuffer, 'priya-two-col.pdf');

    expect(res.status).toBe(200);
    expect(res.body.metadata.layoutMode).toBe('two-column');
    expect(res.body.profile.name).toBe('Priya Nair');
    expect(res.body.profile.projects[0].name).toBe('Telemetry Pipeline');
    expect(res.body.profile.projects[0].link).toBe('https://github.com/priya/telemetry');
    expect(res.body.profile.skills[0].items).toContain('Apache Kafka');
    expect(res.body.profile.education[0].institution).toContain('IIIT Hyderabad');
  });

  it('rejects non-PDF files with 400 status', async () => {
    const res = await request(app)
      .post('/api/portfolio/generate')
      .attach('resume', Buffer.from('plain text file'), 'resume.txt');

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('rejects fake .pdf files without PDF magic header', async () => {
    const res = await request(app)
      .post('/api/portfolio/generate')
      .attach('resume', Buffer.from('not really a pdf'), 'fake.pdf');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_PDF_HEADER');
  });

  it('returns 422 for a PDF with no selectable text', async () => {
    const blankPdf = await buildPdfBuffer((doc) => {
      doc.rect(50, 50, 100, 100).stroke();
    });

    const res = await request(app)
      .post('/api/portfolio/generate')
      .attach('resume', blankPdf, 'scanned.pdf');

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('NO_TEXT_CONTENT');
  });

  it('returns 400 when no file is uploaded', async () => {
    const res = await request(app).post('/api/portfolio/generate');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('MISSING_FILE');
  });

  it('GET /api/samples lists synthetic demo resumes', async () => {
    const res = await request(app).get('/api/samples');
    expect(res.status).toBe(200);
    expect(res.body.samples).toHaveLength(3);
  });

  it('POST /api/portfolio/generate-sample/alex-sharma parses all full-stack resume sections', async () => {
    const res = await request(app).post('/api/portfolio/generate-sample/alex-sharma');
    expect(res.status).toBe(200);
    expect(res.body.profile.name).toBe('Alex Sharma');
    expect(res.body.profile.headline).toBe('Full Stack Developer');
    expect(res.body.profile.about).toContain('TypeScript');
    expect(res.body.profile.experience).toHaveLength(2);
    expect(res.body.profile.experience[0].isInternship).toBe(false);
    expect(res.body.profile.experience[1].isInternship).toBe(true);
    expect(res.body.profile.projects).toHaveLength(2);
    expect(res.body.profile.projects[0].link).toBe(
      'https://github.com/alexsharma-dev/analytics-dashboard',
    );
    expect(res.body.profile.skills.length).toBeGreaterThanOrEqual(3);
    expect(res.body.profile.education).toHaveLength(1);
    expect(res.body.profile.certifications).toHaveLength(2);
    expect(res.body.profile.certifications[0].title).toBe('AWS Certified Developer – Associate');
    expect(res.body.profile.certifications[0].issuer).toBe('Amazon Web Services');
    expect(res.body.metadata.omittedSections).toEqual([]);
  });

  it('POST /api/portfolio/generate-sample/priya-nair parses two-column layout & hyperlinks', async () => {
    const res = await request(app).post('/api/portfolio/generate-sample/priya-nair');
    expect(res.status).toBe(200);
    expect(res.body.metadata.layoutMode).toBe('two-column');
    expect(res.body.profile.name).toBe('Priya Nair');
    expect(res.body.profile.headline).toBe('Backend & Data Systems Engineer');
    expect(res.body.profile.contact.linkedin).toBe('https://linkedin.com/in/priyanair-data');
    expect(res.body.profile.contact.github).toBe('https://github.com/priyanair-data');
    expect(res.body.profile.contact.website).toBe('https://priyanair.dev');
    expect(res.body.profile.skills).toHaveLength(3);
    expect(res.body.profile.experience).toHaveLength(2);
    expect(res.body.profile.projects).toHaveLength(2);
    expect(res.body.profile.education).toHaveLength(1);
    expect(res.body.profile.education[0].period).toBe('2021 – 2023');
    expect(res.body.profile.education[0].grade).toBe('GPA: 9.1 / 10');
    expect(res.body.profile.certifications).toHaveLength(1);
  });

  it('POST /api/portfolio/generate-sample/rohan-verma omits missing sections cleanly', async () => {
    const res = await request(app).post('/api/portfolio/generate-sample/rohan-verma');
    expect(res.status).toBe(200);
    expect(res.body.profile.name).toBe('Rohan Verma');
    expect(res.body.profile.about).toBeUndefined();
    expect(res.body.profile.experience).toEqual([]);
    expect(res.body.profile.certifications).toEqual([]);
    expect(res.body.profile.projects).toHaveLength(2);
    expect(res.body.profile.education).toHaveLength(1);
    expect(res.body.portfolioHtml).not.toContain('id="about"');
    expect(res.body.portfolioHtml).not.toContain('id="experience"');
    expect(res.body.portfolioHtml).not.toContain('id="certifications"');
    expect(res.body.metadata.omittedSections).toEqual([
      'About Me',
      'Work Experience & Internships',
      'Certifications & Achievements',
    ]);
  });
});
