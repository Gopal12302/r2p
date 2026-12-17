import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { assertValidPdfBuffer, uploadPdfMiddleware } from '../middleware/upload.js';
import { enhanceWithOptionalLlm } from '../services/llmEnhancer.js';
import { extractPdfContent } from '../services/pdfExtractor.js';
import {
  generateStaticPortfolioHtml,
  summarizeSections,
} from '../services/portfolioGenerator.js';
import { parseExtractedResume } from '../services/resumeParser.js';
import type { PortfolioResult } from '../types/portfolio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLES_DIR = path.resolve(__dirname, '../../../samples');

interface SampleDefinition {
  id: string;
  fileName: string;
  title: string;
  subtitle: string;
  highlights: string;
}

const SAMPLE_CATALOG: SampleDefinition[] = [
  {
    id: 'alex-sharma',
    fileName: 'alex-sharma-fullstack.pdf',
    title: 'Alex Sharma',
    subtitle: 'Full Stack Developer · Single-Column',
    highlights: 'Complete sections: summary, experience, projects, skills, education & achievements',
  },
  {
    id: 'priya-nair',
    fileName: 'priya-nair-twocolumn.pdf',
    title: 'Priya Nair',
    subtitle: 'Data & Backend Engineer · Two-Column',
    highlights: 'Two-column sidebar layout with embedded hyperlinks & categorized skills',
  },
  {
    id: 'rohan-verma',
    fileName: 'rohan-verma-minimal.pdf',
    title: 'Rohan Verma',
    subtitle: 'CS Undergraduate · Minimal Sections',
    highlights: 'Omits experience & certifications to demonstrate graceful missing-section handling',
  },
];

async function processResumeBuffer(
  buffer: Buffer,
  fileName: string,
): Promise<PortfolioResult> {
  const startTime = Date.now();
  assertValidPdfBuffer(buffer);

  const extracted = await extractPdfContent(buffer);
  const deterministicProfile = parseExtractedResume(extracted);
  const { profile, parserMode } = await enhanceWithOptionalLlm(
    extracted,
    deterministicProfile,
  );
  const portfolioHtml = generateStaticPortfolioHtml(profile);
  const { detectedSections, omittedSections } = summarizeSections(profile);

  return {
    profile,
    portfolioHtml,
    metadata: {
      fileName,
      fileSizeBytes: buffer.length,
      pageCount: extracted.pageCount,
      layoutMode: extracted.layoutMode,
      parserMode,
      detectedSections,
      omittedSections,
      processingTimeMs: Date.now() - startTime,
    },
  };
}

export const portfolioRouter = Router();

portfolioRouter.get('/health', (_req: Request, res: Response) => {
  const llmConfigured =
    (env.llmProvider === 'gemini' && env.geminiApiKey.length > 0) ||
    (env.llmProvider === 'openai' && env.openaiApiKey.length > 0);

  res.json({
    status: 'ok',
    parserMode: llmConfigured ? 'llm-enhanced' : 'deterministic',
    llmProvider: llmConfigured ? env.llmProvider : 'none',
    maxFileSizeBytes: env.maxFileSizeBytes,
  });
});

portfolioRouter.get('/samples', async (_req: Request, res: Response) => {
  const available: SampleDefinition[] = [];
  for (const sample of SAMPLE_CATALOG) {
    try {
      await fs.access(path.join(SAMPLES_DIR, sample.fileName));
      available.push(sample);
    } catch {
      // Sample file not generated yet
    }
  }
  res.json({ samples: available });
});

portfolioRouter.post(
  '/portfolio/generate',
  uploadPdfMiddleware.single('resume'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw new AppError(
          'No PDF file was provided. Please attach a resume file under the "resume" field.',
          400,
          'MISSING_FILE',
        );
      }

      const result = await processResumeBuffer(
        req.file.buffer,
        req.file.originalname || 'resume.pdf',
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

portfolioRouter.post(
  '/portfolio/generate-sample/:sampleId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sample = SAMPLE_CATALOG.find((s) => s.id === req.params.sampleId);
      if (!sample) {
        throw new AppError('Requested sample resume was not found.', 404, 'SAMPLE_NOT_FOUND');
      }

      const filePath = path.join(SAMPLES_DIR, sample.fileName);
      let buffer: Buffer;
      try {
        buffer = await fs.readFile(filePath);
      } catch {
        throw new AppError(
          'Sample PDF file is missing on disk. Run "npm run generate-samples" first.',
          404,
          'SAMPLE_FILE_MISSING',
        );
      }

      const result = await processResumeBuffer(buffer, sample.fileName);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
