/**
 * Escapes HTML special characters to prevent XSS when embedding
 * untrusted resume text inside generated static HTML documents.
 */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes PDF text quirks (ligatures, smart quotes, zero-width chars, excessive spaces).
 */
export function normalizePdfText(input: string): string {
  return input
    .replace(/\uFB00/g, 'ff')
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(/\uFB03/g, 'ffi')
    .replace(/\uFB04/g, 'ffl')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Validates and normalizes an external URL or mailto link.
 * Rejects javascript:, data:, or malformed URIs.
 */
export function sanitizeUrl(rawUrl: string): string | undefined {
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  if (trimmed.toLowerCase().startsWith('mailto:')) {
    const emailPart = trimmed.slice(7).trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailPart) ? `mailto:${emailPart}` : undefined;
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return undefined;
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().replace(/\/+$/, parsed.pathname === '/' ? '' : '');
    }
  } catch {
    return undefined;
  }

  return undefined;
}

/**
 * Strips leading bullet glyphs (•, -, *, ▪, ◦, etc.) and normalizes spacing.
 */
export function stripBulletPrefix(line: string): string {
  return line.replace(/^\s*(?:[•●▪▫◦‣⁃\-–—*]|\d+[.)])\s+/, '').trim();
}

/**
 * Checks whether a line begins with a standard bullet marker.
 */
export function startsWithBullet(line: string): boolean {
  return /^\s*(?:[•●▪▫◦‣⁃*]|\-\s+|\–\s+|\—\s+)/.test(line);
}

/**
 * Deduplicates string arrays case-insensitively while preserving the first occurrence.
 */
export function dedupeCaseInsensitive(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}
