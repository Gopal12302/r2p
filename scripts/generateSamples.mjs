import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const samplesDir = path.join(rootDir, 'samples');

const require = createRequire(new URL('../backend/package.json', import.meta.url));
const PDFDocument = require('pdfkit');

fs.mkdirSync(samplesDir, { recursive: true });

function createPdf(fileName, drawFn) {
  return new Promise((resolve, reject) => {
    const outPath = path.join(samplesDir, fileName);
    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);
    drawFn(doc);
    doc.end();
    stream.on('finish', () => resolve(outPath));
    stream.on('error', reject);
  });
}

function drawSectionHeading(doc, title, x, y, width) {
  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor('#1e3a8a')
    .text(title.toUpperCase(), x, y);
  const lineY = doc.y + 2;
  doc
    .moveTo(x, lineY)
    .lineTo(x + width, lineY)
    .lineWidth(0.8)
    .strokeColor('#cbd5e1')
    .stroke();
  doc.y = lineY + 6;
}

async function generateAlexSharma() {
  await createPdf('alex-sharma-fullstack.pdf', (doc) => {
    const left = 48;
    const contentWidth = doc.page.width - left * 2;

    doc.font('Helvetica-Bold').fontSize(22).fillColor('#0f172a').text('Alex Sharma', left, 42);
    doc.font('Helvetica').fontSize(12).fillColor('#1d4ed8').text('Full Stack Developer', left, doc.y + 2);

    doc.y += 4;
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#475569')
      .text(
        'Bengaluru, India  |  alex.sharma.dev@example.com  |  +91 98765 43210  |  linkedin.com/in/alexsharma-dev  |  github.com/alexsharma-dev',
        left,
        doc.y,
        { width: contentWidth },
      );

    doc.y += 12;
    drawSectionHeading(doc, 'About Me', left, doc.y, contentWidth);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#1e293b')
      .text(
        'Full stack engineer specializing in TypeScript, React, Python, and scalable cloud-native APIs. Passionate about building reliable developer tools, intuitive user interfaces, and data-driven web platforms.',
        left,
        doc.y,
        { width: contentWidth, lineGap: 2 },
      );

    doc.y += 12;
    drawSectionHeading(doc, 'Work Experience & Internships', left, doc.y, contentWidth);

    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0f172a').text('Software Engineer — CloudPulse Technologies', left, doc.y);
    doc.font('Helvetica').fontSize(9.5).fillColor('#475569').text('Jun 2024 – Present  |  Bengaluru, India', left, doc.y + 1);
    doc.y += 4;
    doc.font('Helvetica').fontSize(9.8).fillColor('#1e293b').text('• Architected multi-tenant analytics APIs in Node.js and PostgreSQL serving 120k+ daily requests.', left + 8, doc.y, { width: contentWidth - 8 });
    doc.text('• Reduced dashboard cold-start latency by 38% through React code-splitting and Redis caching.', left + 8, doc.y + 2, { width: contentWidth - 8 });

    doc.y += 8;
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0f172a').text('Full Stack Engineering Intern — FinStack Labs', left, doc.y);
    doc.font('Helvetica').fontSize(9.5).fillColor('#475569').text('Jan 2024 – May 2024  |  Remote', left, doc.y + 1);
    doc.y += 4;
    doc.font('Helvetica').fontSize(9.8).fillColor('#1e293b').text('• Built automated invoice reconciliation workflows using Python FastAPI and React.', left + 8, doc.y, { width: contentWidth - 8 });
    doc.text('• Implemented end-to-end integration test suites covering 90% of payment webhook paths.', left + 8, doc.y + 2, { width: contentWidth - 8 });

    doc.y += 12;
    drawSectionHeading(doc, 'Projects', left, doc.y, contentWidth);

    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0f172a').text('Analytics Dashboard | React, TypeScript, Python, PostgreSQL', left, doc.y, {
      link: 'https://github.com/alexsharma-dev/analytics-dashboard',
    });
    doc.font('Helvetica').fontSize(9.8).fillColor('#1e293b').text('• Real-time SaaS cohort analytics workspace with customizable SQL metric builders and CSV exports.', left + 8, doc.y + 2, { width: contentWidth - 8 });
    doc.text('• Automated anomaly alerts via scheduled Python workers and Slack webhooks.', left + 8, doc.y + 2, { width: contentWidth - 8 });

    doc.y += 7;
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0f172a').text('Career Platform | Node.js, Express, React, Redis', left, doc.y, {
      link: 'https://github.com/alexsharma-dev/career-platform',
    });
    doc.font('Helvetica').fontSize(9.8).fillColor('#1e293b').text('• Full stack campus placement portal matching student skill graphs with verified engineering roles.', left + 8, doc.y + 2, { width: contentWidth - 8 });
    doc.text('• Integrated role-based access control, resume parsing, and interview scheduling.', left + 8, doc.y + 2, { width: contentWidth - 8 });

    doc.y += 12;
    drawSectionHeading(doc, 'Technical Skills', left, doc.y, contentWidth);
    doc.font('Helvetica').fontSize(9.8).fillColor('#1e293b');
    doc.text('Languages: TypeScript, JavaScript, Python, SQL', left, doc.y);
    doc.text('Frameworks & Libraries: React, Next.js, Node.js, Express, Tailwind CSS', left, doc.y + 2);
    doc.text('Databases & Cloud: PostgreSQL, MongoDB, Redis, Docker, AWS', left, doc.y + 2);

    doc.y += 12;
    drawSectionHeading(doc, 'Education', left, doc.y, contentWidth);
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0f172a').text('National Institute of Technology, Karnataka', left, doc.y);
    doc.font('Helvetica').fontSize(9.8).fillColor('#475569').text('B.Tech in Computer Science & Engineering  |  2020 – 2024  |  CGPA: 8.92 / 10', left, doc.y + 2);

    doc.y += 12;
    drawSectionHeading(doc, 'Certifications & Achievements', left, doc.y, contentWidth);
    doc.font('Helvetica').fontSize(9.8).fillColor('#1e293b');
    doc.text('• AWS Certified Developer – Associate — Amazon Web Services (2024)', left + 8, doc.y);
    doc.text('• 1st Place Winner – National Campus FinTech Hackathon (2023)', left + 8, doc.y + 2);
  });
}

async function generatePriyaNair() {
  await createPdf('priya-nair-twocolumn.pdf', (doc) => {
    const leftX = 42;
    const leftWidth = 158;
    const rightX = 224;
    const rightWidth = doc.page.width - rightX - 42;

    // Full-width top header band
    doc.font('Helvetica-Bold').fontSize(22).fillColor('#0f172a').text('Priya Nair', leftX, 40);
    doc.font('Helvetica').fontSize(11.5).fillColor('#2563eb').text('Backend & Data Systems Engineer', leftX, 66);
    doc
      .moveTo(leftX, 88)
      .lineTo(doc.page.width - 42, 88)
      .lineWidth(1)
      .strokeColor('#cbd5e1')
      .stroke();

    // Left Sidebar Column
    let ly = 104;
    doc.y = ly;
    drawSectionHeading(doc, 'Contact', leftX, doc.y, leftWidth);
    doc.font('Helvetica').fontSize(9.2).fillColor('#1e293b');
    doc.text('priya.nair@example.com', leftX, doc.y, { width: leftWidth });
    doc.text('+91 91234 56789', leftX, doc.y + 3, { width: leftWidth });
    doc.text('Hyderabad, India', leftX, doc.y + 3, { width: leftWidth });
    doc.fillColor('#1d4ed8').text('LinkedIn Profile', leftX, doc.y + 4, {
      width: leftWidth,
      link: 'https://linkedin.com/in/priyanair-data',
      underline: true,
    });
    doc.text('GitHub Profile', leftX, doc.y + 3, {
      width: leftWidth,
      link: 'https://github.com/priyanair-data',
      underline: true,
    });
    doc.text('Personal Website', leftX, doc.y + 3, {
      width: leftWidth,
      link: 'https://priyanair.dev',
      underline: true,
    });

    doc.y += 16;
    drawSectionHeading(doc, 'Skills', leftX, doc.y, leftWidth);
    doc.font('Helvetica').fontSize(9.2).fillColor('#1e293b');
    doc.text('Languages: Python, Go, SQL', leftX, doc.y, { width: leftWidth });
    doc.text('Data & Streaming: Apache Kafka, Spark, ClickHouse', leftX, doc.y + 5, { width: leftWidth });
    doc.text('Cloud & Infra: PostgreSQL, Docker, Kubernetes, GCP', leftX, doc.y + 5, { width: leftWidth });

    doc.y += 16;
    drawSectionHeading(doc, 'Education', leftX, doc.y, leftWidth);
    doc.font('Helvetica-Bold').fontSize(9.6).fillColor('#0f172a').text('IIIT Hyderabad', leftX, doc.y, { width: leftWidth });
    doc.font('Helvetica').fontSize(9.2).fillColor('#334155').text('M.Tech in Data Science', leftX, doc.y + 2, { width: leftWidth });
    doc.text('2021 – 2023', leftX, doc.y + 2, { width: leftWidth });
    doc.text('GPA: 9.1 / 10', leftX, doc.y + 2, { width: leftWidth });

    // Right Main Column
    doc.y = 104;
    drawSectionHeading(doc, 'About Me', rightX, doc.y, rightWidth);
    doc.font('Helvetica').fontSize(9.8).fillColor('#1e293b').text(
      'Data systems engineer focused on high-throughput event pipelines, distributed storage optimization, and fault-tolerant backend microservices.',
      rightX,
      doc.y,
      { width: rightWidth, lineGap: 2 },
    );

    doc.y += 14;
    drawSectionHeading(doc, 'Work Experience', rightX, doc.y, rightWidth);
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0f172a').text('Data Platform Engineer | ScaleGrid AI', rightX, doc.y, { width: rightWidth });
    doc.font('Helvetica').fontSize(9.2).fillColor('#475569').text('Jul 2023 – Present  |  Hyderabad, India', rightX, doc.y + 1, { width: rightWidth });
    doc.font('Helvetica').fontSize(9.6).fillColor('#1e293b').text('• Designed Go and Kafka ingestion pipelines processing 450M+ telemetry events per day.', rightX + 8, doc.y + 4, { width: rightWidth - 8 });
    doc.text('• Cut warehouse query costs by 41% via ClickHouse materialized views and partition pruning.', rightX + 8, doc.y + 2, { width: rightWidth - 8 });

    doc.y += 10;
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0f172a').text('Backend Engineering Intern | StreamFlow Systems', rightX, doc.y, { width: rightWidth });
    doc.font('Helvetica').fontSize(9.2).fillColor('#475569').text('May 2022 – Jul 2022  |  Bengaluru, India', rightX, doc.y + 1, { width: rightWidth });
    doc.font('Helvetica').fontSize(9.6).fillColor('#1e293b').text('• Built Python worker services for schema validation and dead-letter queue replay.', rightX + 8, doc.y + 4, { width: rightWidth - 8 });

    doc.y += 14;
    drawSectionHeading(doc, 'Projects', rightX, doc.y, rightWidth);
    doc.font('Helvetica-Bold').fontSize(10.3).fillColor('#0f172a').text('Real-Time Telemetry Pipeline | Go, Kafka, ClickHouse', rightX, doc.y, {
      width: rightWidth,
      link: 'https://github.com/priyanair-data/telemetry-pipeline',
    });
    doc.font('Helvetica').fontSize(9.6).fillColor('#1e293b').text('• Distributed log aggregator with sub-second ingestion latency and Prometheus observability.', rightX + 8, doc.y + 2, { width: rightWidth - 8 });

    doc.y += 8;
    doc.font('Helvetica-Bold').fontSize(10.3).fillColor('#0f172a').text('Query Cost Optimizer | Python, PostgreSQL', rightX, doc.y, { width: rightWidth });
    doc.font('Helvetica').fontSize(9.6).fillColor('#1e293b').text('• Static SQL plan analyzer recommending composite indexes for slow transactional queries.', rightX + 8, doc.y + 2, { width: rightWidth - 8 });

    doc.y += 14;
    drawSectionHeading(doc, 'Certifications', rightX, doc.y, rightWidth);
    doc.font('Helvetica').fontSize(9.6).fillColor('#1e293b').text('• Google Cloud Professional Data Engineer — Google Cloud (2024)', rightX + 8, doc.y, { width: rightWidth - 8 });
  });
}

async function generateRohanVerma() {
  await createPdf('rohan-verma-minimal.pdf', (doc) => {
    const left = 50;
    const width = doc.page.width - left * 2;

    doc.font('Helvetica-Bold').fontSize(21).fillColor('#0f172a').text('Rohan Verma', left, 48);
    doc.font('Helvetica').fontSize(11).fillColor('#334155').text('Computer Science Undergraduate', left, doc.y + 3);
    doc.font('Helvetica').fontSize(9.5).fillColor('#475569').text(
      'Pune, India  |  rohan.verma@example.com  |  github.com/rohanverma-cs',
      left,
      doc.y + 5,
      { width },
    );

    doc.y += 16;
    drawSectionHeading(doc, 'Education', left, doc.y, width);
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0f172a').text('Pune Institute of Computer Technology', left, doc.y);
    doc.font('Helvetica').fontSize(9.8).fillColor('#334155').text('B.E. in Information Technology  |  2022 – 2026  |  CGPA: 8.6 / 10', left, doc.y + 2);

    doc.y += 14;
    drawSectionHeading(doc, 'Technical Skills', left, doc.y, width);
    doc.font('Helvetica').fontSize(10).fillColor('#1e293b').text('C++, Java, TypeScript, React, Node.js, MySQL, Git', left, doc.y);

    doc.y += 14;
    drawSectionHeading(doc, 'Projects', left, doc.y, width);
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0f172a').text('Campus Event Hub | React, Node.js, MySQL', left, doc.y, {
      link: 'https://github.com/rohanverma-cs/campus-event-hub',
    });
    doc.font('Helvetica').fontSize(9.8).fillColor('#1e293b').text('• Student club discovery and RSVP web application with QR check-in.', left + 8, doc.y + 2, { width: width - 8 });

    doc.y += 8;
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0f172a').text('Algorithm Visualizer | TypeScript, HTML5 Canvas', left, doc.y);
    doc.font('Helvetica').fontSize(9.8).fillColor('#1e293b').text('• Interactive step-by-step visualization for Dijkstra, A*, and sorting algorithms.', left + 8, doc.y + 2, { width: width - 8 });
  });
}

await Promise.all([generateAlexSharma(), generatePriyaNair(), generateRohanVerma()]);
console.log('Generated synthetic sample PDFs in:', samplesDir);
