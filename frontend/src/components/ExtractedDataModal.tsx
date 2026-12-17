import { CheckCircle2, MinusCircle, X } from 'lucide-react';
import { useEffect } from 'react';
import type { PortfolioResult } from '../types/portfolio';

interface ExtractedDataModalProps {
  result: PortfolioResult;
  onClose: () => void;
}

export function ExtractedDataModal({ result, onClose }: ExtractedDataModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const { metadata, profile } = result;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Extracted Structured Profile Data"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Extracted Structured Profile Data
            </h2>
            <p className="text-xs text-slate-500">
              Read-only audit of parsed sections ({metadata.layoutMode},{' '}
              {metadata.pageCount} page{metadata.pageCount === 1 ? '' : 's'},{' '}
              {metadata.processingTimeMs} ms)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5">
          {/* Section Presence Summary */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                Included Sections ({metadata.detectedSections.length})
              </div>
              <ul className="mt-2 space-y-1 text-xs text-emerald-900">
                {metadata.detectedSections.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <MinusCircle className="h-4 w-4" />
                Gracefully Omitted ({metadata.omittedSections.length})
              </div>
              {metadata.omittedSections.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  All expected resume sections were present in this PDF.
                </p>
              ) : (
                <ul className="mt-2 space-y-1 text-xs text-slate-600">
                  {metadata.omittedSections.map((s) => (
                    <li key={s}>• {s} (not in resume)</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Structured JSON Payload */}
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Parsed JSON Output
            </h3>
            <pre className="max-h-96 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {JSON.stringify(profile, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
