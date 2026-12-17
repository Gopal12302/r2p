export interface ExtractedLink {
  url: string;
  label: string;
  page: number;
  topY: number;
  x: number;
}

export interface ExtractedLine {
  text: string;
  fontSize: number;
  isBold: boolean;
  isItalic: boolean;
  page: number;
  topY: number;
  x: number;
  column: 'header' | 'left' | 'right' | 'single';
  links: ExtractedLink[];
}

export interface ExtractedDocument {
  pageCount: number;
  layoutMode: 'single-column' | 'two-column';
  medianFontSize: number;
  lines: ExtractedLine[];
  links: ExtractedLink[];
  fullText: string;
}

export interface ContactLink {
  label: string;
  url: string;
  platform: 'linkedin' | 'github' | 'website' | 'email' | 'other';
}

export interface ContactInfo {
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  github?: string;
  website?: string;
  links: ContactLink[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface ExperienceItem {
  role: string;
  company: string;
  period?: string;
  location?: string;
  isInternship?: boolean;
  highlights: string[];
}

export interface ProjectItem {
  name: string;
  description?: string;
  techStack: string[];
  period?: string;
  link?: string;
  highlights: string[];
}

export interface EducationItem {
  institution: string;
  degree: string;
  period?: string;
  grade?: string;
  highlights: string[];
}

export interface CertificationItem {
  title: string;
  issuer?: string;
  date?: string;
  type: 'certification' | 'achievement';
  link?: string;
}

export interface StructuredResume {
  name: string;
  headline?: string;
  about?: string;
  contact: ContactInfo;
  skills: SkillGroup[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  certifications: CertificationItem[];
}

export interface GenerationMetadata {
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  layoutMode: 'single-column' | 'two-column';
  parserMode: 'deterministic' | 'llm-enhanced' | 'deterministic-fallback';
  detectedSections: string[];
  omittedSections: string[];
  processingTimeMs: number;
}

export interface PortfolioResult {
  profile: StructuredResume;
  portfolioHtml: string;
  metadata: GenerationMetadata;
}
