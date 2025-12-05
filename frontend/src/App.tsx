import { useEffect, useState } from 'react';
import { useMutation } from 'convex/react';
import { api } from '../../convex/functions/_generated/api';
import { GardenCanvas } from './features/garden/GardenCanvas';

type DemoInfo = {
  gardenId: string;
  areaId: string;
  bedIds: string[];
  cropIds: {
    carrot: string;
    lettuce: string;
    tomato: string;
    bean: string;
    kale: string;
    bushBean?: string;
  };
};

export const App = () => {
  const seedDemoData = useMutation(api.demo.seedDemoData);

  const [demoGardenId, setDemoGardenId] = useState<string | null>(null);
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
          const info = result as DemoInfo;
          setDemoGardenId(info.gardenId);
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
          <p className="mt-2 text-xs text-slate-600">Check Convex dev server and reload.</p>
        </div>
      </main>
    );
  }

  if (!demoGardenId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">
        <p className="text-sm text-slate-700">Loading demo garden...</p>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto flex h-screen max-w-6xl flex-col px-4 pb-4 pt-6">
        <header className="space-y-1 text-center">
          <h1 className="text-3xl font-semibold">Square Foot Gardener</h1>
          <p className="text-sm text-slate-600">Scroll and zoom the garden, then click squares to plant.</p>
        </header>

        <main className="mt-6 flex-1">
          <GardenCanvas gardenId={demoGardenId} />
        </main>
      </div>
    </div>
  );
};

export default App;
