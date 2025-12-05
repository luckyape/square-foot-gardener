import { useEffect, useState } from 'react';
import { useMutation } from 'convex/react';
import { api } from '../../convex/functions/_generated/api';
import { BedGrid } from './features/beds/BedGrid';

type SeedResult = {
  bedId: string;
  cropIds: { carrot: string; bushBean: string };
};

export const App = () => {
  const seedDemoData = useMutation(api.demo.seedDemoData);

  const [seedResult, setSeedResult] = useState<SeedResult | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const runSeed = async () => {
      try {
        setStatus('loading');
        setError(null);
        const result = await seedDemoData({});
        if (!cancelled) {
          setSeedResult(result as SeedResult);
          setStatus('ready');
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Failed to seed demo data';
          setError(message);
          setStatus('error');
        }
      }
    };

    runSeed();
    return () => {
      cancelled = true;
    };
  }, [seedDemoData]);

  if (status === 'loading' || status === 'idle') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">
        <p className="text-sm text-slate-700">Seeding demo data...</p>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">
        <div className="text-center">
          <p className="text-sm text-red-600">{error ?? 'Something went wrong.'}</p>
          <p className="text-xs text-slate-600 mt-2">Check Convex dev server and reload.</p>
        </div>
      </main>
    );
  }

  if (!seedResult) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">
        <p className="text-sm text-slate-700">No demo data available.</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-50 p-6 text-slate-900">
      <header className="mb-6 text-center">
        <h1 className="text-2xl font-semibold">Square Foot Gardener</h1>
        <p className="text-sm text-slate-600">Click squares to add or remove a placement.</p>
      </header>

      <section className="w-full max-w-2xl">
        <BedGrid bedId={seedResult.bedId} defaultCropId={seedResult.cropIds.carrot} />
      </section>
    </main>
  );
};

export default App;
