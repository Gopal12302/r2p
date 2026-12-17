import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { PortfolioPreview } from './components/PortfolioPreview';
import { ProcessingSteps } from './components/ProcessingSteps';
import { UploadStudio } from './components/UploadStudio';
import {
  fetchHealth,
  fetchSamples,
  generatePortfolioFromFile,
  generatePortfolioFromSample,
} from './services/api';
import type { PortfolioResult, SampleResume } from './types/portfolio';

type StudioState = 'upload' | 'processing' | 'preview';

export function App() {
  const [view, setView] = useState<StudioState>('upload');
  const [activeFileName, setActiveFileName] = useState('');
  const [result, setResult] = useState<PortfolioResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [samples, setSamples] = useState<SampleResume[]>([]);
  const [maxFileSizeBytes, setMaxFileSizeBytes] = useState(10 * 1024 * 1024);
  const [llmConfigured, setLlmConfigured] = useState(false);
  const [llmProvider, setLlmProvider] = useState('none');

  useEffect(() => {
    fetchHealth()
      .then((health) => {
        setMaxFileSizeBytes(health.maxFileSizeBytes);
        setLlmConfigured(health.llmProvider !== 'none');
        setLlmProvider(health.llmProvider);
      })
      .catch(() => {
        // Backend health is optional at initial mount
      });

    fetchSamples()
      .then(setSamples)
      .catch(() => {
        // Samples list is optional
      });
  }, []);

  const handleFileSelected = async (file: File) => {
    setErrorMessage(null);
    setActiveFileName(file.name);
    setView('processing');

    try {
      const generated = await generatePortfolioFromFile(file);
      setResult(generated);
      setView('preview');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to process the uploaded PDF.',
      );
      setView('upload');
    }
  };

  const handleSampleSelected = async (sampleId: string) => {
    const matched = samples.find((s) => s.id === sampleId);
    setErrorMessage(null);
    setActiveFileName(matched?.fileName || `${sampleId}.pdf`);
    setView('processing');

    try {
      const generated = await generatePortfolioFromSample(sampleId);
      setResult(generated);
      setView('preview');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to generate portfolio from sample.',
      );
      setView('upload');
    }
  };

  const handleReset = () => {
    setResult(null);
    setErrorMessage(null);
    setActiveFileName('');
    setView('upload');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        hasResult={view === 'preview'}
        llmConfigured={llmConfigured}
        llmProvider={llmProvider}
        onReset={handleReset}
      />

      <main>
        {view === 'upload' && (
          <UploadStudio
            samples={samples}
            maxFileSizeBytes={maxFileSizeBytes}
            errorMessage={errorMessage}
            onFileSelected={handleFileSelected}
            onSampleSelected={handleSampleSelected}
            onClearError={() => setErrorMessage(null)}
          />
        )}

        {view === 'processing' && <ProcessingSteps fileName={activeFileName} />}

        {view === 'preview' && result && <PortfolioPreview result={result} />}
      </main>
    </div>
  );
}

export default App;
