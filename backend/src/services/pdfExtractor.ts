import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { AppError } from '../middleware/errorHandler.js';
import type { ExtractedDocument, ExtractedLine, ExtractedLink } from '../types/portfolio.js';
import { normalizePdfText, sanitizeUrl } from '../utils/textUtils.js';

interface RawSpan {
  str: string;
  x: number;
  width: number;
  topY: number;
  fontSize: number;
  isBold: boolean;
  isItalic: boolean;
  page: number;
}

interface RawLinkAnnot {
  url: string;
  x1: number;
  topY1: number;
  x2: number;
  topY2: number;
  page: number;
}

/**
 * Groups raw positioned spans into logical visual lines ordered top-to-bottom, left-to-right.
 */
function buildLinesFromSpans(
  spans: RawSpan[],
  links: RawLinkAnnot[],
  column: ExtractedLine['column'],
): ExtractedLine[] {
  if (spans.length === 0) return [];

  const sorted = [...spans].sort((a, b) => {
    const yDiff = a.topY - b.topY;
    if (Math.abs(yDiff) > Math.max(2.5, Math.min(a.fontSize, b.fontSize) * 0.4)) {
      return yDiff;
    }
    return a.x - b.x;
  });

  const groups: RawSpan[][] = [];
  for (const span of sorted) {
    const currentGroup = groups[groups.length - 1];
    if (!currentGroup) {
      groups.push([span]);
      continue;
    }

    const avgY =
      currentGroup.reduce((acc, s) => acc + s.topY, 0) / currentGroup.length;
    const avgFont =
      currentGroup.reduce((acc, s) => acc + s.fontSize, 0) / currentGroup.length;
    const tolerance = Math.max(2.8, avgFont * 0.45);

    if (Math.abs(span.topY - avgY) <= tolerance) {
      currentGroup.push(span);
    } else {
      groups.push([span]);
    }
  }

  const lines: ExtractedLine[] = [];

  for (const group of groups) {
    group.sort((a, b) => a.x - b.x);

    let text = '';
    let prevEnd = 0;
    let totalChars = 0;
    let boldChars = 0;
    let italicChars = 0;
    let weightedFontSum = 0;

    for (let i = 0; i < group.length; i++) {
      const span = group[i];
      const cleaned = normalizePdfText(span.str);
      if (!cleaned) continue;

      if (text.length > 0) {
        const gap = span.x - prevEnd;
        if (gap > Math.max(12, span.fontSize * 1.4)) {
          text += '  ';
        } else if (gap > Math.max(1.2, span.fontSize * 0.14)) {
          text += ' ';
        }
      }

      text += cleaned;
      prevEnd = span.x + Math.max(span.width, cleaned.length * span.fontSize * 0.45);

      const charLen = cleaned.length;
      totalChars += charLen;
      if (span.isBold) boldChars += charLen;
      if (span.isItalic) italicChars += charLen;
      weightedFontSum += span.fontSize * charLen;
    }

    const finalText = text.replace(/\s{3,}/g, '  ').trim();
    if (!finalText) continue;

    const minX = group[0].x;
    const maxX = Math.max(...group.map((s) => s.x + s.width));
    const avgY = group.reduce((acc, s) => acc + s.topY, 0) / group.length;
    const avgFontSize =
      totalChars > 0 ? Math.round((weightedFontSum / totalChars) * 10) / 10 : group[0].fontSize;

    // Match PDF link annotations whose bounding box overlaps this visual line
    const lineLinks: ExtractedLink[] = [];
    for (const annot of links) {
      if (annot.page !== group[0].page) continue;
      const verticalMatch =
        avgY >= annot.topY1 - 2 && avgY <= annot.topY2 + avgFontSize * 0.35;
      const horizontalMatch = maxX >= annot.x1 - 2 && minX <= annot.x2 + 2;
      if (verticalMatch && horizontalMatch) {
        // Find overlapping span text to use as the anchor label
        const matchedSpans = group.filter(
          (s) => s.x + s.width >= annot.x1 - 2 && s.x <= annot.x2 + 2,
        );
        const label = normalizePdfText(matchedSpans.map((s) => s.str).join(' ')) || finalText;
        if (!lineLinks.some((l) => l.url === annot.url)) {
          lineLinks.push({
            url: annot.url,
            label,
            page: annot.page,
            topY: avgY,
            x: minX,
          });
        }
      }
    }

    lines.push({
      text: finalText,
      fontSize: avgFontSize,
      isBold: totalChars > 0 && boldChars / totalChars >= 0.55,
      isItalic: totalChars > 0 && italicChars / totalChars >= 0.55,
      page: group[0].page,
      topY: avgY,
      x: minX,
      column,
      links: lineLinks,
    });
  }

  return lines;
}

/**
 * Detects whether a page uses a two-column layout and returns the horizontal split X coordinate.
 */
function detectColumnSplit(
  spans: RawSpan[],
  pageWidth: number,
  pageHeight: number,
): number | null {
  const nonEmpty = spans.filter((s) => s.str.trim().length > 0);
  if (nonEmpty.length < 6) return null;

  const minX = pageWidth * 0.25;
  const maxX = pageWidth * 0.66;
  const cutoffs = [pageHeight * 0.11, pageHeight * 0.22];

  let bestSplit: { x: number; gutterWidth: number; crossings: number } | null = null;

  for (const cutoffY of cutoffs) {
    const bodySpans = nonEmpty.filter((s) => s.topY > cutoffY);
    if (bodySpans.length < 6) continue;

    for (let candidateX = minX; candidateX <= maxX; candidateX += 3) {
      let crossings = 0;
      let leftChars = 0;
      let rightChars = 0;
      let maxLeftEnd = 0;
      let minRightStart = pageWidth;

      for (const span of bodySpans) {
        const startX = span.x;
        const endX = span.x + Math.max(span.width, span.str.trim().length * span.fontSize * 0.4);

        if (startX < candidateX - 2 && endX > candidateX + 2) {
          crossings++;
        } else if (endX <= candidateX + 2) {
          leftChars += span.str.trim().length;
          if (endX > maxLeftEnd) maxLeftEnd = endX;
        } else {
          rightChars += span.str.trim().length;
          if (startX < minRightStart) minRightStart = startX;
        }
      }

      const maxAllowedCrossings = Math.max(0, Math.floor(bodySpans.length * 0.03));
      const gutterWidth = minRightStart - maxLeftEnd;

      if (
        crossings <= maxAllowedCrossings &&
        leftChars >= 25 &&
        rightChars >= 40 &&
        gutterWidth >= 14
      ) {
        if (
          !bestSplit ||
          crossings < bestSplit.crossings ||
          (crossings === bestSplit.crossings && gutterWidth > bestSplit.gutterWidth)
        ) {
          bestSplit = { x: candidateX, gutterWidth, crossings };
        }
      }
    }

    if (bestSplit) break;
  }

  return bestSplit ? bestSplit.x : null;
}

/**
 * Extracts layout-aware text lines, font metadata, and hyperlink annotations from a PDF buffer.
 */
export async function extractPdfContent(pdfBuffer: Buffer): Promise<ExtractedDocument> {
  let pdfDoc;
  try {
    const loadingTask = getDocument({
      data: new Uint8Array(pdfBuffer),
      verbosity: 0,
      useSystemFonts: true,
      isEvalSupported: false,
      disableFontFace: true,
    });
    pdfDoc = await loadingTask.promise;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (/password/i.test(msg)) {
      throw new AppError(
        'This PDF is password-protected. Please upload an unprotected PDF resume.',
        422,
        'ENCRYPTED_PDF',
      );
    }
    throw new AppError(
      'Could not read the uploaded PDF. The file may be corrupted or malformed.',
      422,
      'CORRUPT_PDF',
    );
  }

  const allLines: ExtractedLine[] = [];
  const allLinks: ExtractedLink[] = [];
  const allFontSizes: number[] = [];
  let hasTwoColumnPage = false;

  try {
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.0 });
      const [textContent, annotations] = await Promise.all([
        page.getTextContent({ includeMarkedContent: false }),
        page.getAnnotations(),
      ]);

      const pageLinks: RawLinkAnnot[] = [];
      for (const annot of annotations) {
        if (annot.subtype === 'Link' && typeof annot.url === 'string' && Array.isArray(annot.rect)) {
          const safeUrl = sanitizeUrl(annot.url);
          if (!safeUrl) continue;
          const [x1, y1, x2, y2] = annot.rect;
          pageLinks.push({
            url: safeUrl,
            x1: Math.min(x1, x2),
            topY1: viewport.height - Math.max(y1, y2),
            x2: Math.max(x1, x2),
            topY2: viewport.height - Math.min(y1, y2),
            page: pageNum,
          });
        }
      }

      const pageSpans: RawSpan[] = [];
      const styles = textContent.styles || {};

      for (const item of textContent.items) {
        if (!('str' in item) || !item.str || !item.str.trim()) continue;
        const transform = item.transform;
        const fontSize =
          Math.round(Math.hypot(transform[0], transform[1]) * 10) / 10 ||
          Math.round((item.height || 10) * 10) / 10;
        const fontStyle = styles[item.fontName]?.fontFamily || '';
        const fontDescriptor = `${item.fontName || ''} ${fontStyle}`;
        const isBold = /bold|black|heavy|semibold|demi|700|800|900/i.test(fontDescriptor);
        const isItalic = /italic|oblique/i.test(fontDescriptor);

        const span: RawSpan = {
          str: item.str,
          x: transform[4],
          width: item.width || 0,
          topY: viewport.height - transform[5],
          fontSize,
          isBold,
          isItalic,
          page: pageNum,
        };
        pageSpans.push(span);
        allFontSizes.push(fontSize);
      }

      const splitX = detectColumnSplit(pageSpans, viewport.width, viewport.height);

      if (splitX !== null) {
        hasTwoColumnPage = true;
        // Identify any full-width top header band spanning across the column gutter
        let headerCutoffY = -1;
        for (const span of pageSpans) {
          const endX = span.x + Math.max(span.width, span.str.trim().length * span.fontSize * 0.4);
          if (span.topY < viewport.height * 0.34 && span.x < splitX - 2 && endX > splitX + 2) {
            if (span.topY > headerCutoffY) {
              headerCutoffY = span.topY;
            }
          }
        }

        const headerSpans: RawSpan[] = [];
        const leftSpans: RawSpan[] = [];
        const rightSpans: RawSpan[] = [];

        for (const span of pageSpans) {
          if (headerCutoffY >= 0 && span.topY <= headerCutoffY + 5) {
            headerSpans.push(span);
          } else {
            const centerX = span.x + span.width / 2;
            if (centerX < splitX) {
              leftSpans.push(span);
            } else {
              rightSpans.push(span);
            }
          }
        }

        allLines.push(...buildLinesFromSpans(headerSpans, pageLinks, 'header'));
        allLines.push(...buildLinesFromSpans(leftSpans, pageLinks, 'left'));
        allLines.push(...buildLinesFromSpans(rightSpans, pageLinks, 'right'));
      } else {
        allLines.push(...buildLinesFromSpans(pageSpans, pageLinks, 'single'));
      }

      // Collect all unique link annotations even if not directly overlapping a text span
      for (const link of pageLinks) {
        if (!allLinks.some((l) => l.url === link.url)) {
          allLinks.push({
            url: link.url,
            label: link.url,
            page: link.page,
            topY: link.topY1,
            x: link.x1,
          });
        }
      }
    }
  } finally {
    await pdfDoc.destroy();
  }

  if (allLines.length === 0) {
    throw new AppError(
      'No selectable text was found in this PDF. Please upload a text-based PDF resume (scanned or image-only PDFs are not supported).',
      422,
      'NO_TEXT_CONTENT',
    );
  }

  // Merge rich anchor labels from matched line links into global links list
  for (const line of allLines) {
    for (const link of line.links) {
      const existing = allLinks.find((l) => l.url === link.url);
      if (existing && existing.label === existing.url && link.label !== link.url) {
        existing.label = link.label;
      } else if (!existing) {
        allLinks.push(link);
      }
    }
  }

  const sortedFonts = [...allFontSizes].sort((a, b) => a - b);
  const medianFontSize = sortedFonts[Math.floor(sortedFonts.length / 2)] || 10;

  return {
    pageCount: pdfDoc.numPages,
    layoutMode: hasTwoColumnPage ? 'two-column' : 'single-column',
    medianFontSize,
    lines: allLines,
    links: allLinks,
    fullText: allLines.map((l) => l.text).join('\n'),
  };
}
