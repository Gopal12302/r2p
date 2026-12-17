import type { HealthResponse, PortfolioResult, SampleResume } from '../types/portfolio';

const API_BASE = '/api';

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;

  if (!response.ok) {
    throw new Error(
      payload?.error || `Request failed with status ${response.status}.`,
    );
  }

  if (!payload) {
    throw new Error('Server returned an empty response.');
  }

  return payload;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE}/health`);
  return parseJsonResponse<HealthResponse>(response);
}

export async function fetchSamples(): Promise<SampleResume[]> {
  const response = await fetch(`${API_BASE}/samples`);
  const data = await parseJsonResponse<{ samples: SampleResume[] }>(response);
  return data.samples;
}

export async function generatePortfolioFromFile(file: File): Promise<PortfolioResult> {
  const formData = new FormData();
  formData.append('resume', file);

  const response = await fetch(`${API_BASE}/portfolio/generate`, {
    method: 'POST',
    body: formData,
  });

  return parseJsonResponse<PortfolioResult>(response);
}

export async function generatePortfolioFromSample(sampleId: string): Promise<PortfolioResult> {
  const response = await fetch(`${API_BASE}/portfolio/generate-sample/${encodeURIComponent(sampleId)}`, {
    method: 'POST',
  });

  return parseJsonResponse<PortfolioResult>(response);
}
