import { env } from '../config/env.js';
import type { ExtractedDocument, StructuredResume } from '../types/portfolio.js';
import { dedupeCaseInsensitive, sanitizeUrl } from '../utils/textUtils.js';

const EXTRACTION_SYSTEM_PROMPT = `You are a strict, factual resume parser. Convert the provided resume text and extracted hyperlink annotations into a JSON object matching the exact schema below.

CRITICAL RULES:
1. ONLY extract facts explicitly present in the resume text or hyperlinks.
2. NEVER invent, guess, embellish, or fabricate any bio, headline, skills, dates, descriptions, or links.
3. If a section or field is absent in the resume, leave it omitted/null or as an empty array [].
4. Return ONLY valid JSON with this exact structure:
{
  "name": "string",
  "headline": "string | null",
  "about": "string | null",
  "contact": {
    "email": "string | null",
    "phone": "string | null",
    "location": "string | null",
    "linkedin": "string | null",
    "github": "string | null",
    "website": "string | null"
  },
  "skills": [{ "category": "string", "items": ["string"] }],
  "experience": [{ "role": "string", "company": "string", "period": "string | null", "location": "string | null", "isInternship": true, "highlights": ["string"] }],
  "projects": [{ "name": "string", "description": "string | null", "techStack": ["string"], "period": "string | null", "link": "string | null", "highlights": ["string"] }],
  "education": [{ "institution": "string", "degree": "string", "period": "string | null", "grade": "string | null", "highlights": ["string"] }],
  "certifications": [{ "title": "string", "issuer": "string | null", "date": "string | null", "type": "certification | achievement", "link": "string | null" }]
}`;

function asNonEmptyString(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return dedupeCaseInsensitive(
    val.filter((item): item is string => typeof item === 'string'),
  );
}

/**
 * Validates and normalizes an untrusted LLM JSON response, falling back to deterministic fields where appropriate.
 */
function sanitizeLlmProfile(
  raw: Record<string, unknown>,
  fallback: StructuredResume,
): StructuredResume {
  const rawContact = (typeof raw.contact === 'object' && raw.contact !== null
    ? raw.contact
    : {}) as Record<string, unknown>;

  const email = asNonEmptyString(rawContact.email) ?? fallback.contact.email;
  const phone = asNonEmptyString(rawContact.phone) ?? fallback.contact.phone;
  const location = asNonEmptyString(rawContact.location) ?? fallback.contact.location;
  const linkedin =
    (asNonEmptyString(rawContact.linkedin) &&
      sanitizeUrl(asNonEmptyString(rawContact.linkedin)!)) ??
    fallback.contact.linkedin;
  const github =
    (asNonEmptyString(rawContact.github) &&
      sanitizeUrl(asNonEmptyString(rawContact.github)!)) ??
    fallback.contact.github;
  const website =
    (asNonEmptyString(rawContact.website) &&
      sanitizeUrl(asNonEmptyString(rawContact.website)!)) ??
    fallback.contact.website;

  const links = [...fallback.contact.links];
  const upsertLink = (label: string, url: string | undefined, platform: 'email' | 'linkedin' | 'github' | 'website') => {
    if (!url) return;
    if (!links.some((l) => l.url === url)) {
      links.push({ label, url, platform });
    }
  };
  upsertLink(email || '', email ? `mailto:${email}` : undefined, 'email');
  upsertLink('LinkedIn', linkedin, 'linkedin');
  upsertLink('GitHub', github, 'github');
  if (website) {
    try {
      upsertLink(new URL(website).hostname.replace(/^www\./, ''), website, 'website');
    } catch {
      // ignore invalid
    }
  }

  const skills = Array.isArray(raw.skills)
    ? raw.skills
        .filter((g): g is Record<string, unknown> => typeof g === 'object' && g !== null)
        .map((g) => ({
          category: asNonEmptyString(g.category) || 'Technical Skills',
          items: asStringArray(g.items),
        }))
        .filter((g) => g.items.length > 0)
    : fallback.skills;

  const experience = Array.isArray(raw.experience)
    ? raw.experience
        .filter((e): e is Record<string, unknown> => typeof e === 'object' && e !== null)
        .map((e) => ({
          role: asNonEmptyString(e.role) || '',
          company: asNonEmptyString(e.company) || '',
          period: asNonEmptyString(e.period),
          location: asNonEmptyString(e.location),
          isInternship:
            typeof e.isInternship === 'boolean'
              ? e.isInternship
              : /\bintern/i.test(`${asNonEmptyString(e.role) || ''} ${asNonEmptyString(e.company) || ''}`),
          highlights: asStringArray(e.highlights),
        }))
        .filter((e) => e.role || e.company)
    : fallback.experience;

  const projects = Array.isArray(raw.projects)
    ? raw.projects
        .filter((p): p is Record<string, unknown> => typeof p === 'object' && p !== null)
        .map((p) => {
          const rawLink = asNonEmptyString(p.link);
          return {
            name: asNonEmptyString(p.name) || '',
            description: asNonEmptyString(p.description),
            techStack: asStringArray(p.techStack),
            period: asNonEmptyString(p.period),
            link: rawLink ? sanitizeUrl(rawLink) : undefined,
            highlights: asStringArray(p.highlights),
          };
        })
        .filter((p) => p.name)
    : fallback.projects;

  const education = Array.isArray(raw.education)
    ? raw.education
        .filter((ed): ed is Record<string, unknown> => typeof ed === 'object' && ed !== null)
        .map((ed) => ({
          institution: asNonEmptyString(ed.institution) || '',
          degree: asNonEmptyString(ed.degree) || '',
          period: asNonEmptyString(ed.period),
          grade: asNonEmptyString(ed.grade),
          highlights: asStringArray(ed.highlights),
        }))
        .filter((ed) => ed.institution || ed.degree)
    : fallback.education;

  const certifications = Array.isArray(raw.certifications)
    ? raw.certifications
        .filter((c): c is Record<string, unknown> => typeof c === 'object' && c !== null)
        .map((c) => {
          const rawLink = asNonEmptyString(c.link);
          return {
            title: asNonEmptyString(c.title) || '',
            issuer: asNonEmptyString(c.issuer),
            date: asNonEmptyString(c.date),
            type: (c.type === 'achievement' ? 'achievement' : 'certification') as
              | 'certification'
              | 'achievement',
            link: rawLink ? sanitizeUrl(rawLink) : undefined,
          };
        })
        .filter((c) => c.title)
    : fallback.certifications;

  return {
    name: asNonEmptyString(raw.name) || fallback.name,
    headline: asNonEmptyString(raw.headline) ?? fallback.headline,
    about: asNonEmptyString(raw.about) ?? fallback.about,
    contact: {
      email,
      phone,
      location,
      linkedin,
      github,
      website,
      links,
    },
    skills,
    experience,
    projects,
    education,
    certifications,
  };
}

async function callGemini(userContent: string): Promise<Record<string, unknown>> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel,
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: EXTRACTION_SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: userContent }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const jsonText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!jsonText) throw new Error('Gemini returned empty response');

  return JSON.parse(jsonText) as Record<string, unknown>;
}

async function callOpenAiCompatible(userContent: string): Promise<Record<string, unknown>> {
  const response = await fetch(`${env.openaiBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.openaiApiKey}`,
    },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      model: env.openaiModel,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: EXTRACTION_SYSTEM_PROMPT },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI-compatible API returned status ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const jsonText = data.choices?.[0]?.message?.content;
  if (!jsonText) throw new Error('OpenAI returned empty response');

  return JSON.parse(jsonText) as Record<string, unknown>;
}

/**
 * Optionally refines parsed resume fields using a configured LLM provider.
 * Always falls back safely to the deterministic parser if no key is set or if an API call fails.
 */
export async function enhanceWithOptionalLlm(
  doc: ExtractedDocument,
  deterministicProfile: StructuredResume,
): Promise<{
  profile: StructuredResume;
  parserMode: 'deterministic' | 'llm-enhanced' | 'deterministic-fallback';
}> {
  const useGemini = env.llmProvider === 'gemini' && env.geminiApiKey.length > 0;
  const useOpenAi = env.llmProvider === 'openai' && env.openaiApiKey.length > 0;

  if (!useGemini && !useOpenAi) {
    return { profile: deterministicProfile, parserMode: 'deterministic' };
  }

  const linksSummary =
    doc.links.length > 0
      ? `\n\nExtracted Hyperlinks:\n${doc.links.map((l) => `- "${l.label}": ${l.url}`).join('\n')}`
      : '';
  const userContent = `Resume Text:\n${doc.fullText}${linksSummary}`;

  try {
    const rawJson = useGemini
      ? await callGemini(userContent)
      : await callOpenAiCompatible(userContent);
    return {
      profile: sanitizeLlmProfile(rawJson, deterministicProfile),
      parserMode: 'llm-enhanced',
    };
  } catch (err) {
    console.warn(
      '[LLM Enhancer] Falling back to deterministic parser:',
      err instanceof Error ? err.message : err,
    );
    return {
      profile: deterministicProfile,
      parserMode: 'deterministic-fallback',
    };
  }
}
