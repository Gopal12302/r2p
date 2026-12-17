import type {
  CertificationItem,
  ContactInfo,
  ContactLink,
  EducationItem,
  ExperienceItem,
  ExtractedDocument,
  ExtractedLine,
  ExtractedLink,
  ProjectItem,
  SkillGroup,
  StructuredResume,
} from '../types/portfolio.js';
import {
  dedupeCaseInsensitive,
  sanitizeUrl,
  startsWithBullet,
  stripBulletPrefix,
} from '../utils/textUtils.js';

type SectionKey =
  | 'about'
  | 'education'
  | 'experience'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'contact';

interface SectionBlock {
  key: SectionKey;
  rawHeading: string;
  lines: ExtractedLine[];
}

const DATE_RANGE_REGEX =
  /(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{4}|(?:0?[1-9]|1[0-2])\/\d{4}|(?:Spring|Summer|Fall|Autumn|Winter)\s+\d{4}|(?:19|20)\d{2})\s*(?:[-–—]|to)\s*(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{4}|(?:0?[1-9]|1[0-2])\/\d{4}|(?:19|20)\d{2}|Present|Current|Now|Ongoing|Expected(?:\s+\w+)?\s+\d{4})/i;

const SINGLE_YEAR_OR_MONTH_REGEX =
  /(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(?:19|20)\d{2}|(?:Expected|Class of|Graduated)\s+(?:[A-Za-z]+\s+)?(?:19|20)\d{2}|\b(?:19|20)\d{2}\b)/i;

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const URL_IN_TEXT_REGEX =
  /(?:https?:\/\/|www\.|(?:linkedin\.com|github\.com|gitlab\.com|leetcode\.com|kaggle\.com|behance\.net|dribbble\.com|medium\.com)\/)[a-zA-Z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/gi;

const DEGREE_KEYWORDS =
  /\b(?:b\.?\s?tech|b\.?\s?e\.?|b\.?\s?sc|b\.?\s?s\.?|b\.?\s?a\.?|b\.?\s?c\.?\s?a|m\.?\s?tech|m\.?\s?e\.?|m\.?\s?sc|m\.?\s?s\.?|m\.?\s?b\.?\s?a|m\.?\s?c\.?\s?a|ph\.?\s?d|bachelor(?:'s)?|master(?:'s)?|diploma|associate|high school|higher secondary|senior secondary|12th|10th|ssc|hsc|cbse|icse)\b/i;

const INSTITUTION_KEYWORDS =
  /\b(?:university|institute|college|school|academy|polytechnic|iit|nit|iiit|bits|mit|stanford|harvard|berkeley|faculty of)\b/i;

const GRADE_REGEX =
  /(?:cgpa|gpa|sgpa|cpi|grade|percentage|marks|score)\s*[:\-]?\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?%?)|(\d+(?:\.\d+)?\s*\/\s*(?:10|4(?:\.0)?)|(?:\d{2}(?:\.\d+)?%))/i;

const SECTION_HEADING_MAP: Array<{ key: SectionKey; patterns: RegExp[] }> = [
  {
    key: 'about',
    patterns: [
      /^(?:about|about me|summary|professional summary|career summary|executive summary|profile|professional profile|objective|career objective|overview|bio)$/i,
    ],
  },
  {
    key: 'experience',
    patterns: [
      /^(?:(?:work|professional|relevant|industry)\s+)?experience(?:\s*(?:&|and)\s*internships?)?$/i,
      /^(?:employment|employment history|work history|career history|internships?|internship experience|work\s*(?:&|and)\s*leadership)$/i,
    ],
  },
  {
    key: 'projects',
    patterns: [
      /^(?:projects|featured projects|key projects|personal projects|academic projects|selected projects|notable projects|major projects|technical projects|open\s*source(?:\s+projects)?)$/i,
    ],
  },
  {
    key: 'skills',
    patterns: [
      /^(?:skills|technical skills|professional skills|core skills|core competencies|competencies|technologies|tech stack|technical stack|tools\s*(?:&|and)\s*technologies|skills\s*(?:&|and)\s*(?:expertise|tools|technologies)|technical proficiencies|programming languages)$/i,
    ],
  },
  {
    key: 'education',
    patterns: [
      /^(?:education|academic background|academic qualifications|qualifications|academics|education\s*(?:&|and)\s*training|educational background)$/i,
    ],
  },
  {
    key: 'certifications',
    patterns: [
      /^(?:certifications?|certificates?|licenses?\s*(?:&|and)\s*certifications?|courses?\s*(?:&|and)\s*certifications?|certifications?\s*(?:&|and)\s*achievements?|achievements?\s*(?:&|and)\s*certifications?|achievements?|awards?|honors?|honors?\s*(?:&|and)\s*awards?|awards?\s*(?:&|and)\s*achievements?|accomplishments?|publications?)$/i,
    ],
  },
  {
    key: 'contact',
    patterns: [
      /^(?:contact|contact me|contact info|contact information|links|profiles|social links|get in touch|details|personal details)$/i,
    ],
  },
];

function classifySectionHeading(
  line: ExtractedLine,
  medianFontSize: number,
): SectionKey | null {
  if (startsWithBullet(line.text)) return null;
  if (line.text.length > 60) return null;

  // Strip trailing colon, pipe, dashes, and common decorative icons
  const normalized = line.text
    .replace(/^[^a-zA-Z0-9]+/, '')
    .replace(/[:\-–—|_•]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized || normalized.split(/\s+/).length > 6) return null;

  for (const entry of SECTION_HEADING_MAP) {
    if (entry.patterns.some((rx) => rx.test(normalized))) {
      const isAllCaps =
        normalized === normalized.toUpperCase() && /[A-Z]/.test(normalized);
      const hasHeadingCue =
        line.isBold ||
        isAllCaps ||
        line.fontSize >= medianFontSize * 1.04 ||
        line.text.trim().endsWith(':') ||
        normalized.split(/\s+/).length <= 3;

      if (hasHeadingCue) {
        return entry.key;
      }
    }
  }

  return null;
}

function extractDateRange(text: string): { date?: string; rest: string } {
  const rangeMatch = text.match(DATE_RANGE_REGEX);
  if (rangeMatch && rangeMatch[0]) {
    const cleanedRest = text
      .replace(rangeMatch[0], '')
      .replace(/\s*[|·•—–-]\s*$/, '')
      .replace(/^\s*[|·•—–-]\s*/, '')
      .replace(/\(\s*\)/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return { date: rangeMatch[0].trim(), rest: cleanedRest };
  }

  const singleMatch = text.match(SINGLE_YEAR_OR_MONTH_REGEX);
  if (singleMatch && singleMatch[0]) {
    // Only extract a single date if it appears near the end or inside parentheses or after separator
    const idx = text.indexOf(singleMatch[0]);
    const isTrailingOrParen =
      idx >= text.length - singleMatch[0].length - 6 ||
      /\([^)]*\)/.test(text.slice(Math.max(0, idx - 2), idx + singleMatch[0].length + 2));
    if (isTrailingOrParen) {
      const cleanedRest = text
        .replace(singleMatch[0], '')
        .replace(/\(\s*\)/g, '')
        .replace(/\s*[|·•—–-]\s*$/, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      return { date: singleMatch[0].trim(), rest: cleanedRest };
    }
  }

  return { rest: text };
}

function classifyPlatform(url: string): ContactLink['platform'] {
  const lower = url.toLowerCase();
  if (lower.startsWith('mailto:')) return 'email';
  if (lower.includes('linkedin.com')) return 'linkedin';
  if (lower.includes('github.com')) return 'github';
  return 'website';
}

function extractPhone(text: string): string | undefined {
  // Remove date ranges and URLs first so years aren't mistaken for phone numbers
  const stripped = text
    .replace(DATE_RANGE_REGEX, ' ')
    .replace(URL_IN_TEXT_REGEX, ' ')
    .replace(EMAIL_REGEX, ' ');

  const candidates = stripped.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?){2,4}\d{3,5}/g);
  if (!candidates) return undefined;

  for (const cand of candidates) {
    const clean = cand.trim();
    const digits = clean.replace(/\D/g, '');
    // Reject obvious years or overly short/long numbers
    if (digits.length < 8 || digits.length > 15) continue;
    if (/^(19|20)\d{2}(19|20)\d{2}$/.test(digits)) continue;
    if (/^\d{4}\s*[-–]\s*\d{4}$/.test(clean)) continue;
    return clean;
  }
  return undefined;
}

function extractLocation(lines: ExtractedLine[]): string | undefined {
  for (const line of lines) {
    const explicit = line.text.match(/(?:location|address|based in)\s*[:\-]\s*([^|•]+)/i);
    if (explicit && explicit[1]) {
      return explicit[1].trim();
    }

    // Split pipe/bullet separated contact bars and inspect tokens
    const segments = line.text.split(/[|•·]/).map((s) => s.trim());
    for (const seg of segments) {
      if (
        !seg ||
        seg.includes('@') ||
        /https?:|www\.|github|linkedin/i.test(seg) ||
        /\d{5,}/.test(seg)
      ) {
        continue;
      }
      // Match "City, State" or "City, Country" (e.g. "Bengaluru, India", "San Francisco, CA")
      if (
        /^[A-Z][a-zA-Z.\s]{1,25},\s*[A-Z][a-zA-Z.\s]{1,20}$/.test(seg) &&
        !DEGREE_KEYWORDS.test(seg) &&
        !INSTITUTION_KEYWORDS.test(seg)
      ) {
        return seg;
      }
    }
  }
  return undefined;
}

function findCandidateNameAndHeadline(
  doc: ExtractedDocument,
  headerLines: ExtractedLine[],
): { name: string; headline?: string } {
  const page1Lines = doc.lines.filter((l) => l.page === 1);
  const topCandidates = page1Lines.filter(
    (l) =>
      l.topY < 320 &&
      !startsWithBullet(l.text) &&
      !classifySectionHeading(l, doc.medianFontSize) &&
      !/@/.test(l.text) &&
      !/^https?:\/\//i.test(l.text) &&
      !/^(?:resume|curriculum vitae|cv)$/i.test(l.text.trim()),
  );

  // Pick the largest font-size line on Page 1 that looks like a person's name
  const sortedByProminence = [...topCandidates].sort((a, b) => {
    const sizeDiff = b.fontSize - a.fontSize;
    if (Math.abs(sizeDiff) >= 1.5) return sizeDiff;
    return a.topY - b.topY;
  });

  let nameLine: ExtractedLine | undefined;
  for (const cand of sortedByProminence) {
    const cleaned = cand.text.replace(/[|•·].*$/, '').trim();
    const words = cleaned.split(/\s+/);
    const looksLikeName =
      words.length >= 1 &&
      words.length <= 5 &&
      cleaned.length >= 2 &&
      cleaned.length <= 48 &&
      !/\d{4}/.test(cleaned) &&
      /^[A-Za-zÀ-ÖØ-öø-ÿ.'-]+(?:\s+[A-Za-zÀ-ÖØ-öø-ÿ.'-]+){0,4}$/.test(cleaned);
    if (looksLikeName) {
      nameLine = cand;
      break;
    }
  }

  if (!nameLine && headerLines.length > 0) {
    nameLine = headerLines[0];
  }

  let name = nameLine ? nameLine.text.trim() : 'Portfolio Owner';
  let headline: string | undefined;

  // Handle "Alex Sharma | Full Stack Developer" on the same line
  if (/[|—–]/.test(name)) {
    const parts = name.split(/[|—–]/).map((p) => p.trim());
    if (parts.length >= 2 && parts[0].split(/\s+/).length <= 4) {
      name = parts[0];
      if (!/@|http|\d{5}/.test(parts[1]) && parts[1].length <= 70) {
        headline = parts[1];
      }
    }
  }

  // Look right below the name line (in the same column) for an explicit headline
  if (!headline && nameLine) {
    const sameColumnBelow = page1Lines
      .filter(
        (l) =>
          l.column === nameLine.column &&
          l.topY > nameLine.topY &&
          l.topY <= nameLine.topY + 48 &&
          !classifySectionHeading(l, doc.medianFontSize),
      )
      .sort((a, b) => a.topY - b.topY);

    for (const candidate of sameColumnBelow) {
      const t = candidate.text.trim();
      if (!t || startsWithBullet(t)) continue;
      if (
        /@|https?:\/\/|www\.|github\.com|linkedin\.com/i.test(t) ||
        extractPhone(t) ||
        /^[A-Z][a-zA-Z\s]+,\s*[A-Z][a-zA-Z\s]+$/.test(t)
      ) {
        continue;
      }
      if (t.length >= 3 && t.length <= 75 && t.split(/\s+/).length <= 10) {
        headline = t;
        break;
      }
      // Stop if we hit a multi-sentence summary paragraph
      if (t.length > 75) break;
    }
  }

  return { name, headline };
}

function parseContact(
  headerLines: ExtractedLine[],
  contactSectionLines: ExtractedLine[],
  allDocLinks: ExtractedLink[],
): ContactInfo {
  const sourceLines = [...headerLines, ...contactSectionLines];
  const combinedText = sourceLines.map((l) => l.text).join('\n');

  const emails = combinedText.match(EMAIL_REGEX) || [];
  let email = emails[0]?.toLowerCase();

  // Check mailto annotations
  if (!email) {
    const mailtoLink = allDocLinks.find((l) => l.url.startsWith('mailto:'));
    if (mailtoLink) {
      email = mailtoLink.url.replace(/^mailto:/i, '').toLowerCase();
    }
  }

  const phone = extractPhone(combinedText);
  const location = extractLocation(sourceLines);

  // Collect URLs from header/contact text + header/contact line annotations + global profile annotations
  const discoveredUrls = new Map<string, string>();

  const registerUrl = (raw: string, preferredLabel?: string) => {
    const clean = sanitizeUrl(raw);
    if (!clean || clean.startsWith('mailto:')) return;
    if (!discoveredUrls.has(clean)) {
      discoveredUrls.set(clean, preferredLabel || clean);
    }
  };

  for (const line of sourceLines) {
    for (const link of line.links) {
      registerUrl(link.url, link.label);
    }
    const textMatches = line.text.match(URL_IN_TEXT_REGEX) || [];
    for (const m of textMatches) {
      registerUrl(m);
    }
  }

  // Also inspect global PDF annotations that look like profile links (LinkedIn, GitHub profile, personal site)
  for (const link of allDocLinks) {
    if (link.url.startsWith('mailto:')) continue;
    const lower = link.url.toLowerCase();
    const isLinkedIn = lower.includes('linkedin.com/in/');
    const isGitHubProfile = /^https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9-]+\/?$/i.test(
      link.url,
    );
    const isPortfolioLabel = /\b(portfolio|website|site|blog|twitter|x\.com|leetcode|kaggle)\b/i.test(
      link.label,
    );
    if (isLinkedIn || isGitHubProfile || isPortfolioLabel) {
      registerUrl(link.url, link.label);
    }
  }

  let linkedin: string | undefined;
  let github: string | undefined;
  let website: string | undefined;
  const links: ContactLink[] = [];

  for (const [url, label] of discoveredUrls.entries()) {
    const platform = classifyPlatform(url);
    if (platform === 'linkedin' && !linkedin) {
      linkedin = url;
      links.push({ label: 'LinkedIn', url, platform: 'linkedin' });
    } else if (platform === 'github') {
      const pathParts = new URL(url).pathname.split('/').filter(Boolean);
      if (pathParts.length === 1 && !github) {
        github = url;
        links.push({ label: 'GitHub', url, platform: 'github' });
      } else if (pathParts.length >= 2) {
        // Repo link appears in header/contact? Still record only if no profile exists or as other link
        if (!github) {
          github = `https://github.com/${pathParts[0]}`;
        }
      }
    } else if (platform === 'website') {
      if (!website && !/vercel\.app|netlify\.app|herokuapp\.com/.test(url)) {
        website = url;
      }
      const cleanLabel =
        label && label !== url && label.length <= 28
          ? label
          : new URL(url).hostname.replace(/^www\./, '');
      links.push({ label: cleanLabel, url, platform: 'website' });
    }
  }

  if (email) {
    links.unshift({ label: email, url: `mailto:${email}`, platform: 'email' });
  }

  return {
    email,
    phone,
    location,
    linkedin,
    github,
    website,
    links,
  };
}

function joinWrappedParagraphs(lines: ExtractedLine[]): string | undefined {
  if (lines.length === 0) return undefined;
  const chunks: string[] = [];

  for (const line of lines) {
    const trimmed = stripBulletPrefix(line.text);
    if (!trimmed) continue;
    if (startsWithBullet(line.text)) {
      chunks.push(`• ${trimmed}`);
    } else if (chunks.length > 0 && !chunks[chunks.length - 1].startsWith('• ')) {
      const prev = chunks[chunks.length - 1];
      if (prev.endsWith('-')) {
        chunks[chunks.length - 1] = prev.slice(0, -1) + trimmed;
      } else {
        chunks[chunks.length - 1] = `${prev} ${trimmed}`;
      }
    } else {
      chunks.push(trimmed);
    }
  }

  const result = chunks.join('\n').trim();
  return result || undefined;
}

function parseSkills(lines: ExtractedLine[]): SkillGroup[] {
  const groups = new Map<string, string[]>();
  let activeCategory = 'Technical Skills';

  const addSkillItems = (category: string, rawItems: string) => {
    const normalizedCategory = category.trim() || 'Technical Skills';
    const parts = rawItems
      .split(/[,•|·;]+|\s+\/\s+/)
      .map((s) => stripBulletPrefix(s).trim())
      .filter((s) => s.length >= 1 && s.length <= 45);

    if (parts.length === 0) return;
    const existing = groups.get(normalizedCategory) || [];
    groups.set(normalizedCategory, dedupeCaseInsensitive([...existing, ...parts]));
  };

  for (const line of lines) {
    const cleaned = stripBulletPrefix(line.text);
    if (!cleaned) continue;

    // Check for "Category: skill1, skill2, skill3"
    const colonMatch = cleaned.match(/^([A-Za-z0-9 &/+().-]{2,34}):\s+(.+)$/);
    if (colonMatch && !/^https?$/i.test(colonMatch[1])) {
      activeCategory = colonMatch[1].trim();
      addSkillItems(activeCategory, colonMatch[2]);
    } else {
      addSkillItems(activeCategory, cleaned);
    }
  }

  return Array.from(groups.entries())
    .filter(([, items]) => items.length > 0)
    .map(([category, items]) => ({ category, items }));
}

function isLocationOnly(text: string): boolean {
  const clean = text.trim();
  return (
    /^(?:remote|hybrid|on-?site)$/i.test(clean) ||
    /^[A-Z][a-zA-Z.\s]{1,25},\s*[A-Z][a-zA-Z.\s]{1,20}$/.test(clean)
  );
}

function splitRoleAndCompany(text: string): {
  role: string;
  company: string;
  location?: string;
} {
  // Handle "Role — Company | Location" or "Role | Company" or "Role at Company"
  const atMatch = text.match(/^(.+?)\s+at\s+(.+)$/i);
  if (atMatch) {
    return { role: atMatch[1].trim(), company: atMatch[2].trim() };
  }

  const parts = text
    .split(/\s*[|—–·]\s*|\s+-\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return { role: '', company: '' };
  }

  if (parts.length === 1) {
    if (isLocationOnly(parts[0])) {
      return { role: '', company: '', location: parts[0] };
    }
    return { role: parts[0], company: '' };
  }

  if (parts.length === 2) {
    if (isLocationOnly(parts[1])) {
      return { role: parts[0], company: '', location: parts[1] };
    }
    return { role: parts[0], company: parts[1] };
  }

  return {
    role: parts[0],
    company: parts[1],
    location: parts.slice(2).join(', '),
  };
}

function parseExperience(lines: ExtractedLine[], sectionHeading: string): ExperienceItem[] {
  const entries: Array<{ headerLines: ExtractedLine[]; bullets: string[] }> = [];
  const normalizedHeading = sectionHeading.replace(/[:\-–—]/g, '').trim();
  const sectionIsExclusivelyInternships = /^\s*internships?(?:\s+experience)?\s*$/i.test(
    normalizedHeading,
  );

  for (const line of lines) {
    const text = line.text.trim();
    if (!text) continue;

    if (startsWithBullet(text)) {
      if (entries.length === 0) {
        entries.push({ headerLines: [], bullets: [] });
      }
      entries[entries.length - 1].bullets.push(stripBulletPrefix(text));
      continue;
    }

    const current = entries[entries.length - 1];
    const hasDate = DATE_RANGE_REGEX.test(text);
    const hasSeparator = /\s[|—–·]\s|\s-\s/.test(text);

    // Determine if this non-bullet line starts a new entry or continues a bullet/header
    if (!current) {
      entries.push({ headerLines: [line], bullets: [] });
      continue;
    }

    if (current.bullets.length > 0) {
      // Check if it's a wrapped continuation of the previous bullet vs a new entry header
      const looksLikeNewEntry =
        line.isBold || hasDate || hasSeparator || (text.length <= 65 && !/[.!?]$/.test(text));
      if (looksLikeNewEntry) {
        entries.push({ headerLines: [line], bullets: [] });
      } else {
        const lastIdx = current.bullets.length - 1;
        current.bullets[lastIdx] = `${current.bullets[lastIdx]} ${text}`.trim();
      }
    } else if (current.headerLines.length === 1) {
      const firstAlreadyHasDate = DATE_RANGE_REGEX.test(current.headerLines[0].text);
      if (firstAlreadyHasDate && hasDate) {
        entries.push({ headerLines: [line], bullets: [] });
      } else {
        current.headerLines.push(line);
      }
    } else {
      entries.push({ headerLines: [line], bullets: [] });
    }
  }

  const results: ExperienceItem[] = [];
  for (const entry of entries) {
    if (entry.headerLines.length === 0 && entry.bullets.length === 0) continue;

    let period: string | undefined;
    let role = '';
    let company = '';
    let location: string | undefined;

    const cleanHeaders = entry.headerLines.map((h) => {
      const extracted = extractDateRange(h.text);
      if (extracted.date && !period) {
        period = extracted.date;
      }
      return { text: extracted.rest, isBold: h.isBold };
    });

    if (cleanHeaders.length === 1) {
      const split = splitRoleAndCompany(cleanHeaders[0].text);
      role = split.role;
      company = split.company;
      location = split.location;
    } else if (cleanHeaders.length >= 2) {
      const first = cleanHeaders[0].text;
      const second = cleanHeaders[1].text;

      // Determine whether Line 1 is Role or Company, or Line 2 is purely location/date metadata
      const roleWordRx =
        /\b(engineer|developer|intern|analyst|designer|architect|manager|lead|consultant|scientist|associate|fellow|trainee|researcher)\b/i;
      if (isLocationOnly(second)) {
        const splitFirst = splitRoleAndCompany(first);
        role = splitFirst.role;
        company = splitFirst.company;
        location = splitFirst.location || second;
      } else if (roleWordRx.test(second) && !roleWordRx.test(first)) {
        company = first;
        const splitSecond = splitRoleAndCompany(second);
        role = splitSecond.role;
        location = splitSecond.location;
      } else {
        const splitFirst = splitRoleAndCompany(first);
        role = splitFirst.role;
        const splitSecond = splitRoleAndCompany(second);
        company = splitFirst.company || splitSecond.role;
        location = splitFirst.location || splitSecond.location || splitSecond.company || undefined;
        if (location === company) location = undefined;
      }
    }

    if (!role && !company && entry.bullets.length === 0) continue;

    const isInternship =
      sectionIsExclusivelyInternships || /\bintern(?:ship)?\b/i.test(`${role} ${company}`);

    results.push({
      role: role || company || 'Experience',
      company: role ? company : '',
      period,
      location,
      isInternship,
      highlights: entry.bullets,
    });
  }

  return results;
}

function parseProjects(lines: ExtractedLine[]): ProjectItem[] {
  const entries: Array<{
    headerLines: ExtractedLine[];
    bullets: string[];
    links: ExtractedLink[];
  }> = [];

  for (const line of lines) {
    const text = line.text.trim();
    if (!text) continue;

    if (startsWithBullet(text)) {
      if (entries.length === 0) {
        entries.push({ headerLines: [], bullets: [], links: [] });
      }
      entries[entries.length - 1].bullets.push(stripBulletPrefix(text));
      entries[entries.length - 1].links.push(...line.links);
      continue;
    }

    const current = entries[entries.length - 1];
    const isTechLine = /^(?:tech(?:nology|nologies)?\s*stack|tools|built with|stack)\s*[:\-]/i.test(
      text,
    );

    if (!current) {
      entries.push({ headerLines: [line], bullets: [], links: [...line.links] });
      continue;
    }

    if (isTechLine) {
      current.headerLines.push(line);
      current.links.push(...line.links);
      continue;
    }

    if (current.bullets.length > 0) {
      const looksLikeNewProject =
        line.isBold ||
        DATE_RANGE_REGEX.test(text) ||
        /\s[|—–·]\s/.test(text) ||
        (text.length <= 65 && !/[.!?]$/.test(text));
      if (looksLikeNewProject) {
        entries.push({ headerLines: [line], bullets: [], links: [...line.links] });
      } else {
        const lastIdx = current.bullets.length - 1;
        current.bullets[lastIdx] = `${current.bullets[lastIdx]} ${text}`.trim();
        current.links.push(...line.links);
      }
    } else if (current.headerLines.length === 1) {
      // A short description sentence right under project title vs a second project
      if (line.isBold || /\s\|\s/.test(text)) {
        entries.push({ headerLines: [line], bullets: [], links: [...line.links] });
      } else {
        current.headerLines.push(line);
        current.links.push(...line.links);
      }
    } else {
      entries.push({ headerLines: [line], bullets: [], links: [...line.links] });
    }
  }

  const projects: ProjectItem[] = [];
  for (const entry of entries) {
    if (entry.headerLines.length === 0 && entry.bullets.length === 0) continue;

    let name = '';
    let description: string | undefined;
    let period: string | undefined;
    let techStack: string[] = [];
    let link: string | undefined = entry.links[0]?.url;

    const firstRaw = entry.headerLines[0]?.text || '';
    const dateExtracted = extractDateRange(firstRaw);
    if (dateExtracted.date) period = dateExtracted.date;

    // Check inline URL in header
    const inlineUrls = dateExtracted.rest.match(URL_IN_TEXT_REGEX);
    if (!link && inlineUrls && inlineUrls[0]) {
      link = sanitizeUrl(inlineUrls[0]);
    }

    // Strip inline URLs & trailing "(GitHub)" / "(Live Demo)" anchor hints from title
    let cleanTitleLine = dateExtracted.rest
      .replace(URL_IN_TEXT_REGEX, '')
      .replace(/\s*\((?:github|repo|live|demo|link|source)\)\s*/gi, ' ')
      .replace(/\s*[|—–-]\s*(?:github|live demo|demo|link)\s*$/i, '')
      .trim();

    if (cleanTitleLine.includes('|')) {
      const [titlePart, ...restParts] = cleanTitleLine.split('|').map((p) => p.trim());
      name = titlePart;
      const rightCombined = restParts.join(', ');
      if (rightCombined.includes(',')) {
        techStack = rightCombined
          .split(',')
          .map((t) => t.trim())
          .filter((t) => t.length > 0 && t.length <= 32);
      } else if (rightCombined) {
        description = rightCombined;
      }
    } else if (/\s[—–]\s/.test(cleanTitleLine)) {
      const [titlePart, ...descParts] = cleanTitleLine.split(/\s[—–]\s/).map((p) => p.trim());
      name = titlePart;
      description = descParts.join(' — ');
    } else {
      name = cleanTitleLine;
    }

    // Process remaining header lines (e.g. Tech Stack line or tagline/description)
    for (let i = 1; i < entry.headerLines.length; i++) {
      const lineText = entry.headerLines[i].text.trim();
      const techMatch = lineText.match(
        /^(?:tech(?:nology|nologies)?\s*stack|tools|built with|stack)\s*[:\-]\s*(.+)$/i,
      );
      if (techMatch) {
        techStack.push(
          ...techMatch[1]
            .split(/[,•|·]+/)
            .map((t) => t.trim())
            .filter((t) => t.length > 0 && t.length <= 32),
        );
      } else if (!description) {
        description = lineText;
      } else {
        description = `${description} ${lineText}`;
      }
    }

    // Extract inline URL from bullets if project link still missing
    if (!link) {
      for (const b of entry.bullets) {
        const match = b.match(URL_IN_TEXT_REGEX);
        if (match && match[0]) {
          link = sanitizeUrl(match[0]);
          break;
        }
      }
    }

    if (!name && entry.bullets.length > 0) {
      name = entry.bullets.shift() || 'Project';
    }
    if (!name) continue;

    projects.push({
      name,
      description,
      techStack: dedupeCaseInsensitive(techStack),
      period,
      link,
      highlights: entry.bullets,
    });
  }

  return projects;
}

function parseEducation(lines: ExtractedLine[]): EducationItem[] {
  const entries: Array<{ headerLines: ExtractedLine[]; bullets: string[] }> = [];

  for (const line of lines) {
    const text = line.text.trim();
    if (!text) continue;

    if (startsWithBullet(text)) {
      if (entries.length === 0) {
        entries.push({ headerLines: [], bullets: [] });
      }
      entries[entries.length - 1].bullets.push(stripBulletPrefix(text));
      continue;
    }

    const current = entries[entries.length - 1];
    const hasDegreeOrSchool =
      DEGREE_KEYWORDS.test(text) || INSTITUTION_KEYWORDS.test(text);
    const dateCheck = extractDateRange(text);
    const isDateOnlyLine = Boolean(dateCheck.date) && dateCheck.rest.length === 0;
    const isGradeOnlyLine =
      GRADE_REGEX.test(text) &&
      text.replace(GRADE_REGEX, '').replace(/[|•·\s]/g, '').length === 0;

    if (!current) {
      entries.push({ headerLines: [line], bullets: [] });
    } else if (isDateOnlyLine || isGradeOnlyLine) {
      // Pure date or GPA lines attach to the current entry unless the entry already has one
      const currentText = current.headerLines.map((h) => h.text).join(' ');
      const alreadyHasDate = DATE_RANGE_REGEX.test(currentText);
      const alreadyHasGrade = GRADE_REGEX.test(currentText);
      if ((isDateOnlyLine && alreadyHasDate) || (isGradeOnlyLine && alreadyHasGrade)) {
        entries.push({ headerLines: [line], bullets: [] });
      } else {
        current.headerLines.push(line);
      }
    } else if (
      current.bullets.length > 0 ||
      (current.headerLines.length >= 2 && (hasDegreeOrSchool || line.isBold)) ||
      (current.headerLines.length === 1 &&
        INSTITUTION_KEYWORDS.test(current.headerLines[0].text) &&
        INSTITUTION_KEYWORDS.test(text) &&
        !DEGREE_KEYWORDS.test(text))
    ) {
      entries.push({ headerLines: [line], bullets: [] });
    } else {
      current.headerLines.push(line);
    }
  }

  const results: EducationItem[] = [];
  for (const entry of entries) {
    let institution = '';
    let degree = '';
    let period: string | undefined;
    let grade: string | undefined;

    for (const h of entry.headerLines) {
      let text = h.text;
      const dateExtracted = extractDateRange(text);
      if (dateExtracted.date && !period) {
        period = dateExtracted.date;
      }
      text = dateExtracted.rest;

      const gradeMatch = text.match(GRADE_REGEX);
      if (gradeMatch) {
        grade = gradeMatch[0].replace(/^[|•·\s]+/, '').trim();
        text = text
          .replace(gradeMatch[0], '')
          .replace(/\s*[|•·—–-]\s*$/, '')
          .replace(/^\s*[|•·—–-]\s*/, '')
          .trim();
      }

      if (!text) continue;

      const segments = text.split(/\s*[|—–]\s*/).map((s) => s.trim()).filter(Boolean);
      for (const seg of segments) {
        if (DEGREE_KEYWORDS.test(seg) && !degree) {
          degree = seg;
        } else if (INSTITUTION_KEYWORDS.test(seg) && !institution) {
          institution = seg;
        } else if (!institution) {
          institution = seg;
        } else if (!degree) {
          degree = seg;
        } else {
          degree = `${degree} — ${seg}`;
        }
      }
    }

    // Check bullets for grade if not already extracted
    const remainingBullets: string[] = [];
    for (const b of entry.bullets) {
      if (!grade && GRADE_REGEX.test(b) && b.length <= 45) {
        grade = b;
      } else {
        remainingBullets.push(b);
      }
    }

    if (!institution && !degree) continue;

    results.push({
      institution: institution || degree,
      degree: institution && degree ? degree : institution ? '' : degree,
      period,
      grade,
      highlights: remainingBullets,
    });
  }

  return results;
}

function parseCertifications(
  lines: ExtractedLine[],
  sectionHeading: string,
): CertificationItem[] {
  const headingLower = sectionHeading.toLowerCase();
  const defaultType: CertificationItem['type'] =
    /award|achievement|honor|accomplishment/.test(headingLower) &&
    !/certif/.test(headingLower)
      ? 'achievement'
      : 'certification';

  const mergedLines: Array<{ text: string; link?: string }> = [];
  for (const line of lines) {
    const raw = line.text.trim();
    if (!raw) continue;

    if (startsWithBullet(raw) || mergedLines.length === 0 || line.isBold) {
      mergedLines.push({
        text: stripBulletPrefix(raw),
        link: line.links[0]?.url,
      });
    } else {
      const prev = mergedLines[mergedLines.length - 1];
      // Append wrapped line if previous doesn't look complete or current starts lowercase
      if (/^[a-z(]/.test(raw) || prev.text.length < 40) {
        prev.text = `${prev.text} ${raw}`.trim();
        if (!prev.link && line.links[0]?.url) {
          prev.link = line.links[0].url;
        }
      } else {
        mergedLines.push({
          text: stripBulletPrefix(raw),
          link: line.links[0]?.url,
        });
      }
    }
  }

  const items: CertificationItem[] = [];
  for (const item of mergedLines) {
    const { date, rest } = extractDateRange(item.text);
    // Prefer splitting on pipe or em-dash before falling back to spaced hyphen/en-dash
    const parts = /\s*[|—]\s*/.test(rest)
      ? rest.split(/\s*[|—]\s*/).map((p) => p.trim()).filter(Boolean)
      : rest.split(/\s+[–-]\s+/).map((p) => p.trim()).filter(Boolean);
    const title = parts[0] || rest;
    const issuer = parts.length > 1 ? parts.slice(1).join(' · ') : undefined;

    if (!title) continue;

    const isAchievement =
      /\b(winner|finalist|rank|award|hackathon|scholarship|medal|dean's list|first place|1st|2nd|3rd|top \d+%?)\b/i.test(
        title,
      );
    const isCert =
      /\b(certified|certification|certificate|aws|coursera|udemy|google|microsoft|meta|oracle|deeplearning\.ai)\b/i.test(
        `${title} ${issuer || ''}`,
      );

    const type: CertificationItem['type'] = isAchievement
      ? 'achievement'
      : isCert
        ? 'certification'
        : defaultType;

    items.push({
      title,
      issuer,
      date,
      type,
      link: item.link,
    });
  }

  return items;
}

/**
 * Deterministically converts an extracted PDF document into structured portfolio data
 * without inventing details or fabricating missing sections.
 */
export function parseExtractedResume(doc: ExtractedDocument): StructuredResume {
  const blocks: SectionBlock[] = [];
  const headerLines: ExtractedLine[] = [];
  let currentBlock: SectionBlock | null = null;

  for (const line of doc.lines) {
    const sectionKey = classifySectionHeading(line, doc.medianFontSize);
    if (sectionKey) {
      currentBlock = {
        key: sectionKey,
        rawHeading: line.text.trim(),
        lines: [],
      };
      blocks.push(currentBlock);
    } else if (currentBlock) {
      currentBlock.lines.push(line);
    } else {
      headerLines.push(line);
    }
  }

  const { name, headline } = findCandidateNameAndHeadline(doc, headerLines);

  const contactLines = blocks
    .filter((b) => b.key === 'contact')
    .flatMap((b) => b.lines);
  const contact = parseContact(headerLines, contactLines, doc.links);

  // Merge blocks of the same section type across multi-page resumes
  const aboutLines = blocks.filter((b) => b.key === 'about').flatMap((b) => b.lines);
  let about = joinWrappedParagraphs(aboutLines);

  // Capture unheaded summary paragraph in top header if explicitly prose-like
  if (!about) {
    const unheadedSummary = headerLines.filter((l) => {
      const t = l.text.trim();
      return (
        t !== name &&
        t !== headline &&
        t.length >= 65 &&
        t.split(/\s+/).length >= 10 &&
        !/@|https?:\/\/|www\./i.test(t) &&
        !extractPhone(t)
      );
    });
    if (unheadedSummary.length > 0) {
      about = joinWrappedParagraphs(unheadedSummary);
    }
  }

  const skillLines = blocks.filter((b) => b.key === 'skills').flatMap((b) => b.lines);
  const skills = parseSkills(skillLines);

  const experience = blocks
    .filter((b) => b.key === 'experience')
    .flatMap((b) => parseExperience(b.lines, b.rawHeading));

  const projects = blocks
    .filter((b) => b.key === 'projects')
    .flatMap((b) => parseProjects(b.lines));

  const education = blocks
    .filter((b) => b.key === 'education')
    .flatMap((b) => parseEducation(b.lines));

  const certifications = blocks
    .filter((b) => b.key === 'certifications')
    .flatMap((b) => parseCertifications(b.lines, b.rawHeading));

  return {
    name,
    headline,
    about,
    contact,
    skills,
    experience,
    projects,
    education,
    certifications,
  };
}
