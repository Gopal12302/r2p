import { Check, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ProcessingStepsProps {
  fileName: string;
}

const STAGES = [
  'Uploading PDF document to backend',
  'Extracting text blocks, font hierarchy & hyperlinks',
  'Organizing education, experience, skills & projects',
  'Generating responsive static portfolio website',
];

export function ProcessingSteps({ fileName }: ProcessingStepsProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev < STAGES.length - 1 ? prev + 1 : prev));
    }, 450);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Building your portfolio</h2>
            <p className="text-xs font-medium text-slate-500 truncate max-w-xs sm:max-w-sm">
              Processing <span className="text-slate-700">{fileName}</span>
            </p>
          </div>
        </div>

        <ol className="mt-6 space-y-3">
          {STAGES.map((stage, idx) => {
            const isDone = idx < activeIndex;
            const isActive = idx === activeIndex;
            return (
              <li
                key={stage}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                  isDone
                    ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                    : isActive
                      ? 'border-blue-200 bg-blue-50/60 font-medium text-blue-950'
                      : 'border-slate-100 bg-slate-50/50 text-slate-400'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : isActive
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                </span>
                <span>{stage}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
