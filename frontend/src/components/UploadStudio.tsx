import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileCode2,
  FileUp,
  LayoutTemplate,
  Upload,
} from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import type { SampleResume } from '../types/portfolio';

interface UploadStudioProps {
  samples: SampleResume[];
  maxFileSizeBytes: number;
  errorMessage: string | null;
  onFileSelected: (file: File) => void;
  onSampleSelected: (sampleId: string) => void;
  onClearError: () => void;
}

const PIPELINE_STEPS = [
  {
    icon: Upload,
    step: '01',
    title: 'Upload PDF',
    desc: 'Single or multi-column PDF resumes',
  },
  {
    icon: Cpu,
    step: '02',
    title: 'Extract & Parse',
    desc: 'Layout, links & section detection',
  },
  {
    icon: LayoutTemplate,
    step: '03',
    title: 'Organize Profile',
    desc: 'Zero invented data or empty sections',
  },
  {
    icon: FileCode2,
    step: '04',
    title: 'Static Portfolio',
    desc: 'Responsive HTML ready to export',
  },
];

export function UploadStudio({
  samples,
  maxFileSizeBytes,
  errorMessage,
  onFileSelected,
  onSampleSelected,
  onClearError,
}: UploadStudioProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const activeError = localError || errorMessage;
  const maxMb = Math.round(maxFileSizeBytes / (1024 * 1024));

  const validateAndSubmit = (file: File) => {
    setLocalError(null);
    onClearError();

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setLocalError('Unsupported file format. Please choose a valid .pdf resume document.');
      return;
    }

    if (file.size === 0) {
      setLocalError('The selected file is empty. Please choose a valid PDF resume.');
      return;
    }

    if (file.size > maxFileSizeBytes) {
      setLocalError(
        `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is ${maxMb} MB.`,
      );
      return;
    }

    onFileSelected(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndSubmit(file);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Hero Title */}
      <div className="mx-auto max-w-2xl text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Zero Manual Data Entry Required
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Turn your PDF resume into a{' '}
          <span className="bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent">
            digital portfolio
          </span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          Upload a resume in PDF format. Our backend extracts your experience, projects,
          skills, education, and hyperlinks to build a responsive static portfolio website
          in seconds.
        </p>
      </div>

      {/* Error Banner */}
      {activeError && (
        <div
          role="alert"
          className="mx-auto mt-6 flex max-w-2xl items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 shadow-xs"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="flex-1">
            <p className="font-semibold text-red-900">Unable to process resume</p>
            <p className="mt-0.5 text-red-700">{activeError}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              onClearError();
            }}
            className="text-xs font-semibold text-red-700 hover:text-red-900 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Upload Dropzone */}
      <div className="mx-auto mt-6 max-w-2xl">
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all ${
            isDragging
              ? 'border-blue-600 bg-blue-50/70 ring-4 ring-blue-100'
              : 'border-slate-300 bg-white hover:border-blue-500 hover:bg-slate-50/60 shadow-sm'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            aria-label="Upload PDF resume"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) validateAndSubmit(file);
              e.target.value = '';
            }}
          />

          <div
            className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl transition-colors ${
              isDragging
                ? 'bg-blue-600 text-white'
                : 'bg-slate-900 text-white group-hover:bg-blue-600'
            }`}
          >
            <FileUp className="h-6 w-6" />
          </div>

          <p className="text-base font-bold text-slate-900">
            {isDragging ? 'Drop your PDF resume here' : 'Drop your PDF resume or click to browse'}
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            Supports text-based single-column and two-column PDFs up to {maxMb} MB
          </p>

          <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition group-hover:bg-blue-700">
            Select PDF Resume
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>

      {/* Pipeline Overview */}
      <div className="mx-auto mt-6 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4">
        {PIPELINE_STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.step}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Icon className="h-4 w-4" />
                </div>
                <span className="font-mono text-xs font-semibold text-slate-400">
                  {item.step}
                </span>
              </div>
              <h2 className="mt-3 text-sm font-bold text-slate-900">{item.title}</h2>
              <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Synthetic Demo Resumes */}
      {samples.length > 0 && (
        <div className="mx-auto mt-6 max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Try immediately with synthetic sample resumes
              </h2>
              <p className="text-xs text-slate-500">
                Each sample PDF runs end-to-end through the real PDF extraction and
                portfolio generator pipeline.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {samples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  setLocalError(null);
                  onClearError();
                  onSampleSelected(sample.id);
                }}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-left transition hover:border-blue-500 hover:bg-blue-50/40 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 group-hover:text-blue-700">
                      {sample.title}
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-blue-700">
                    {sample.subtitle}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    {sample.highlights}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
