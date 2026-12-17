import {
  Braces,
  CheckCircle2,
  Download,
  ExternalLink,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { useState } from 'react';
import type { PortfolioResult } from '../types/portfolio';
import { ExtractedDataModal } from './ExtractedDataModal';

interface PortfolioPreviewProps {
  result: PortfolioResult;
}

export function PortfolioPreview({ result }: PortfolioPreviewProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [showDataModal, setShowDataModal] = useState(false);

  const { profile, portfolioHtml, metadata } = result;

  const slugName =
    profile.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'portfolio';

  const handleDownloadHtml = () => {
    const blob = new Blob([portfolioHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slugName}-portfolio.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleOpenNewTab = () => {
    const blob = new Blob([portfolioHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Studio Toolbar */}
      <div className="mb-4 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs xl:flex-row xl:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                {profile.name}&rsquo;s Portfolio
              </h1>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                {metadata.layoutMode}
              </span>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                {metadata.detectedSections.length} sections generated
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              Source: {metadata.fileName} · {metadata.processingTimeMs} ms
              {metadata.omittedSections.length > 0
                ? ` · Omitted missing: ${metadata.omittedSections.join(', ')}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {/* Desktop / Mobile Viewport Toggle */}
          <div
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1"
            role="group"
            aria-label="Preview viewport size"
          >
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                viewport === 'desktop'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                viewport === 'mobile'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Mobile
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowDataModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
          >
            <Braces className="h-3.5 w-3.5" />
            Extracted JSON
          </button>

          <button
            type="button"
            onClick={handleOpenNewTab}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Full Page
          </button>

          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Download Static HTML
          </button>
        </div>
      </div>

      {/* Responsive Preview Stage */}
      <div className="flex justify-center rounded-2xl border border-slate-200 bg-slate-200/70 p-2 sm:p-4">
        <div
          className={`overflow-hidden bg-white shadow-lg transition-all duration-300 ${
            viewport === 'mobile'
              ? 'w-[390px] max-w-full rounded-[2rem] border-[8px] border-slate-900'
              : 'w-full rounded-xl border border-slate-200'
          }`}
        >
          <iframe
            srcDoc={portfolioHtml}
            title={`${profile.name} Generated Portfolio`}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            className="h-[75vh] min-h-[580px] w-full border-0 bg-white"
          />
        </div>
      </div>

      {showDataModal && (
        <ExtractedDataModal
          result={result}
          onClose={() => setShowDataModal(false)}
        />
      )}
    </div>
  );
}
