import { FileText, RotateCcw, Sparkles } from 'lucide-react';

interface HeaderProps {
  hasResult: boolean;
  llmConfigured: boolean;
  llmProvider: string;
  onReset: () => void;
}

export function Header({
  hasResult,
  llmConfigured,
  llmProvider,
  onReset,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <FileText className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              Resume2Portfolio
            </span>
            <span className="hidden text-xs text-slate-500 sm:block">
              Automated PDF to Static Portfolio Website
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 sm:inline-flex"
            title={
              llmConfigured
                ? `Using ${llmProvider} API with deterministic fallback`
                : 'Using built-in zero-key layout-aware parser'
            }
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            {llmConfigured ? `LLM Enhanced (${llmProvider})` : 'Local Layout Parser'}
          </span>

          {hasResult && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New Upload
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
