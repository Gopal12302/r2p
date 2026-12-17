import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load from repo root .env if present, then backend/.env
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export interface AppConfig {
  port: number;
  corsOrigin: string;
  maxFileSizeBytes: number;
  llmProvider: 'gemini' | 'openai' | 'none';
  geminiApiKey: string;
  geminiModel: string;
  openaiApiKey: string;
  openaiModel: string;
  openaiBaseUrl: string;
}

function parseProvider(value?: string): 'gemini' | 'openai' | 'none' {
  const normalized = (value || 'none').trim().toLowerCase();
  if (normalized === 'gemini' || normalized === 'openai') {
    return normalized;
  }
  return 'none';
}

const maxMb = Number(process.env.MAX_FILE_SIZE_MB || '10');

export const env: AppConfig = {
  port: Number(process.env.PORT || '5000'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  maxFileSizeBytes: (Number.isFinite(maxMb) && maxMb > 0 ? maxMb : 10) * 1024 * 1024,
  llmProvider: parseProvider(process.env.LLM_PROVIDER),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
  openaiApiKey: (process.env.OPENAI_API_KEY || '').trim(),
  openaiModel: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
  openaiBaseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, ''),
};
