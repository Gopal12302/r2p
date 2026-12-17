# Resume2Portfolio — Automated PDF Resume to Static Portfolio Generator

A full-stack web application that automatically transforms an uploaded PDF resume into a responsive, self-contained static portfolio website — **without requiring manual data entry**.

Built for the **Work2Hire Technical Screening Assessment (Full Stack Engineering)**.

---

## Key Features

- **Zero Manual Data Entry:** Upload a PDF resume (or click one of the built-in synthetic sample PDFs) and immediately preview, inspect, open, or download a complete static HTML portfolio website.
- **Layout-Aware PDF Extraction (`pdfjs-dist`):**
  - Reads exact text coordinates, font sizes, and bold/italic weights rather than naive plain-text dumping.
  - **Two-column resume support:** Automatically detects vertical column gutters so two-column sidebar resumes are read in proper logical column order without mixing text across columns.
  - **Hyperlink annotation extraction:** Recovers embedded clickable URLs (LinkedIn, GitHub, personal websites, project repository/demo links, `mailto:`) directly from PDF link annotations even when only anchor text (e.g., `"GitHub Profile"`) is visible.
- **Graceful Handling of Missing Sections (No Invented Details):** Dynamically builds only the sections present in the uploaded resume (`Name & Headline`, `About Me`, `Work Experience & Internships`, `Projects`, `Technical & Professional Skills`, `Education`, `Certifications & Achievements`, `Contact & Links`). Empty or absent sections are omitted from both the portfolio page and its navigation bar.
- **Zero-Key Deterministic Parser + Optional LLM Enhancement:** Works completely offline out-of-the-box with a deterministic heuristic parser; optionally supports Gemini or OpenAI-compatible APIs via environment variables with automatic fallback.
- **Responsive Static Portfolio Output:** Generates a standalone `<!DOCTYPE html>` portfolio file featuring Desktop & Mobile responsive layout, Light/Dark theme toggle, smooth-scroll navigation, print-friendly styling, and strict HTML/URL sanitization.
- **Robust Error Handling:** Validates file extension, MIME type, file size limit, `%PDF-` magic header, password-protected/corrupted PDFs, and scanned/image-only PDFs with clear error responses (`400`, `413`, `422`).

---

## Technology Stack

| Layer | Technologies | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons | Drag-and-drop upload studio, processing progress view, Desktop/Mobile responsive preview, Extracted JSON audit modal, static HTML download |
| **Backend** | Node.js, Express 4, TypeScript, Multer 2, PDF.js (`pdfjs-dist`) | Multipart PDF ingestion, layout & annotation extraction, resume structuring, static HTML5 generation |
| **Optional AI** | Gemini API or OpenAI-compatible Chat Completions (native `fetch`) | Optional semantic extraction refinement when configured via `.env` |
| **Testing & Tooling** | Vitest, Supertest, PDFKit, Concurrently | Unit tests, end-to-end API tests with generated PDFs, synthetic sample PDF generator |

> **Note on Windows builds:** `frontend/package.json` and `backend/package.json` override `rollup` with `@rollup/wasm-node` so Vite and Vitest run cleanly across environments where native `.node` addons are restricted.

---

## Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── config/env.ts                # Typed environment & optional LLM settings
│   │   ├── middleware/
│   │   │   ├── errorHandler.ts          # Structured HTTP error responses
│   │   │   └── upload.ts                # Multer memory upload & PDF header validation
│   │   ├── routes/portfolioRoutes.ts    # /api/health, /api/samples, /api/portfolio/generate
│   │   ├── services/
│   │   │   ├── pdfExtractor.ts          # Coordinate-aware PDF.js text, style & link extraction
│   │   │   ├── resumeParser.ts          # Deterministic section & entity parser
│   │   │   ├── llmEnhancer.ts           # Optional LLM refinement with safe fallback
│   │   │   └── portfolioGenerator.ts    # Self-contained responsive static HTML generator
│   │   ├── types/portfolio.ts           # Shared TypeScript domain interfaces
│   │   ├── utils/textUtils.ts           # HTML escaping, URL sanitization, text normalization
│   │   ├── app.ts & index.ts            # Express app factory & HTTP entry point
│   └── tests/                           # Unit & integration tests (Vitest + Supertest)
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.tsx               # App header & parser status badge
│   │   │   ├── UploadStudio.tsx         # Drag-and-drop PDF uploader & synthetic sample cards
│   │   │   ├── ProcessingSteps.tsx      # 4-stage pipeline feedback UI
│   │   │   ├── PortfolioPreview.tsx     # Desktop/Mobile viewport toggle, Full Page & HTML export
│   │   │   └── ExtractedDataModal.tsx   # Read-only structured JSON & omitted-sections audit
│   │   ├── services/api.ts              # Typed API client
│   │   └── App.tsx
├── samples/                             # Synthetic sample PDF resumes (generated via PDFKit)
├── scripts/generateSamples.mjs          # Reproducible script to generate samples/*.pdf
├── docs/screenshots/                    # Application & generated portfolio screenshots
├── .env.example                         # Environment variable template (no committed secrets)
└── package.json                         # Root workspace scripts
```

---

## Setup & Execution Instructions

### Prerequisites

- **Node.js** `>= 20.0.0` (tested on Node `v24.18.0`) and **npm**

### 1. Install Dependencies

From the repository root:

```bash
npm run install:all
```

### 2. Configure Environment Variables (Optional)

No `.env` file or external API keys are required to run the application. If you want to customize ports, upload limits, or enable optional LLM-assisted extraction:

```bash
cp .env.example .env
```

Edit `.env` (never commit `.env` or real API keys to Git):

```env
PORT=5000
CORS_ORIGIN=http://localhost:5173
MAX_FILE_SIZE_MB=10

# Optional LLM Enhancement ("none" | "gemini" | "openai")
LLM_PROVIDER=none
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

### 3. Run the Application (Development)

Starts both the Express API (`http://localhost:5000`) and Vite React frontend (`http://localhost:5173`) concurrently:

```bash
npm run dev
```

> **Windows PowerShell tip:** If PowerShell blocks `npm.ps1` due to script execution policy, run `npm.cmd run dev` (and `npm.cmd test`, `npm.cmd run build`) or use Command Prompt / Git Bash.

Open **[http://localhost:5173](http://localhost:5173)** in your browser.

### 4. Production Build & Serve

```bash
npm run build
npm --prefix backend start
```

When `frontend/dist` is built, the Express backend also serves the compiled frontend directly on `http://localhost:5000`.

### 5. Run Tests & Typechecks

```bash
npm run typecheck
npm test
```

*(Optional)* Regenerate the synthetic sample PDFs in `samples/`:

```bash
npm run generate-samples
```

---

## API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service status, active parser mode (`deterministic` or `llm-enhanced`), upload limit |
| `GET` | `/api/samples` | Lists available synthetic demo PDFs in `samples/` |
| `POST` | `/api/portfolio/generate` | Accepts `multipart/form-data` (`resume` PDF field); returns `{ profile, portfolioHtml, metadata }` |
| `POST` | `/api/portfolio/generate-sample/:sampleId` | Runs the exact same PDF extraction and generation pipeline on a synthetic sample (`alex-sharma`, `priya-nair`, `rohan-verma`) |

---

## Implementation Approach

1. **Layout-Aware Extraction (`pdfExtractor.ts`):**
   - Uses Mozilla's `pdfjs-dist` to extract positioned text spans (`x`, `topY`, `width`, `fontSize`, `fontName`) and link annotations (`annot.url` + bounding rectangles) on every page.
   - Scans horizontal x-intervals below the header region for a continuous whitespace gutter with minimal crossing spans to classify pages as `single-column` or `two-column`, reordering two-column pages into `header -> left column -> right column` before assembling lines.
2. **Deterministic Structuring (`resumeParser.ts`):**
   - Identifies the candidate's name by font prominence and vertical position on Page 1, extracts headlines, contact info, and embedded profile links, and splits sections using combined visual cues (bold/font-size/uppercase) and heading dictionaries.
   - Parses categorized or flat skill lists, work experiences & internships (preserving per-role internship detection), project cards with tech stacks and attached links, education entries (supporting multi-line narrow sidebars), and certifications/achievements.
   - When an optional `GEMINI_API_KEY` or `OPENAI_API_KEY` is provided (`llmEnhancer.ts`), an anti-hallucination prompt refines structured extraction with strict schema sanitization and automatic deterministic fallback.
3. **Static Portfolio Generation (`portfolioGenerator.ts`):**
   - Builds a zero-dependency, responsive HTML5 document with CSS custom properties (Light & Dark themes), mobile hamburger navigation, smooth anchor scrolling, and print styles.
   - Escapes all extracted text (`escapeHtml`) and validates all links (`sanitizeUrl`) to block XSS or unsafe URI schemes.
   - Conditionally omits any empty sections from both the DOM and the navbar so minimal resumes render cleanly without placeholder gaps.

---

## Screenshots

### 1. Upload Studio & Synthetic Samples
![Upload Studio](docs/screenshots/01-upload-studio.png)

### 2. Generated Portfolio — Desktop Preview
![Generated Portfolio Desktop](docs/screenshots/02-portfolio-desktop.png)

### 3. Generated Portfolio — Experience & Projects Sections
![Work Experience Section](docs/screenshots/05-generated-portfolio-sections.png)
![Featured Projects and Skills](docs/screenshots/08-projects-and-skills.png)

### 4. Responsive Mobile Preview & Dark Theme
![Mobile Viewport Preview](docs/screenshots/03-portfolio-mobile.png)
![Two-Column Resume Dark Mode](docs/screenshots/07-portfolio-dark-mode.png)

### 5. Extracted JSON Audit & Graceful Missing-Section Omission
![Extracted Structured Profile Data Modal](docs/screenshots/04-extracted-json-modal.png)
![Minimal Resume Graceful Omission](docs/screenshots/06-minimal-omission.png)
