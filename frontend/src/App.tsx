import { useEffect, useMemo, useRef, useState } from 'react';
import { GardenCanvas } from './features/garden/GardenCanvas';
import { TargetsPanel } from './features/targets/TargetsPanel';
import { AreaLayoutCanvas } from './features/areas/AreaLayoutCanvas';
import { AreaList } from './features/areas/AreaList';
import { BedsInAreaPanel } from './features/areas/BedsInAreaPanel';
import { repo } from './offline/repo';
import { startSync, syncNow, useSyncStatus } from './offline/sync';
import { useSettings } from './offline/settings';

export const App = () => {
  const [gardenId, setGardenId] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'planting' | 'layout'>('planting');
  const [activeAreaId, setActiveAreaId] = useState<string | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const syncState = useSyncStatus();
  const { settings, toggleSunMode, setTextScale } = useSettings();

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        setStatus('loading');
        const garden = await repo.getActiveGarden();
        if (cancelled) return;
        setGardenId(garden.id);
        setStatus('ready');
        if (!cleanupRef.current) {
          cleanupRef.current = startSync(garden.id);
        }
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : 'Failed to load garden';
        setError(message);
        setStatus('error');
      }
    };

    init();
    return () => {
      cancelled = true;
      cleanupRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (!gardenId) return;
    // Keep active area valid if IDs change during sync.
    repo.listAreas(gardenId).then((areas) => {
      if (activeAreaId && !areas.find((a) => a.id === activeAreaId)) {
        setActiveAreaId(areas[0]?.id ?? null);
      }
    });
  }, [gardenId, activeAreaId]);

  const syncLabel = useMemo(() => {
    if (syncState.status === 'offline') return 'Offline';
    if (syncState.status === 'syncing') return 'Syncing…';
    if (syncState.status === 'error') return 'Sync error';
    return syncState.pending > 0 ? 'Pending changes' : 'Up to date';
  }, [syncState]);

  const syncBadgeClass = useMemo(() => {
    if (syncState.status === 'offline') return 'bg-slate-200 text-slate-500';
    if (syncState.status === 'syncing') return 'bg-amber-100 text-amber-700';
    if (syncState.status === 'error') return 'bg-red-100 text-red-700';
    if (syncState.pending > 0) return 'bg-amber-100 text-amber-700';
    return 'bg-green-100 text-green-700';
  }, [syncState.status, syncState.pending]);

  if (status === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">
        <p className="text-base font-semibold text-slate-800">Preparing your garden…</p>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">
        <div className="text-center space-y-2">
          <p className="text-base font-semibold text-red-600">{error ?? 'Something went wrong.'}</p>
          <p className="text-sm text-slate-700">Try reconnecting, then sync again.</p>
        </div>
      </main>
    );
  }

  if (!gardenId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">
        <p className="text-base font-semibold text-slate-800">Loading your garden…</p>
      </main>
    );
  }

  return (
    <div className="flex h-dvh flex-col bg-slate-100 text-slate-900 overflow-hidden">
      {/* Compact header bar */}
      <header className="flex-none flex items-center justify-between gap-2 px-2 py-1.5 bg-white border-b border-slate-200">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('planting')}
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${mode === 'planting' ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600'}`}
          >
            Plant
          </button>
          <button
            type="button"
            onClick={() => setMode('layout')}
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${mode === 'layout' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}
          >
            Layout
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSunMode}
            className={`rounded-full px-2 py-1 text-xs font-bold ${settings.sunMode ? 'bg-amber-400 text-amber-900' : 'bg-slate-100 text-slate-500'}`}
            aria-label={settings.sunMode ? 'Sun mode on' : 'Sun mode off'}
          >
            ☀️
          </button>
          <div className={`rounded-full px-2 py-1 text-[10px] font-bold ${syncBadgeClass}`}>
            {syncLabel}
          </div>
          <button
            type="button"
            onClick={() => syncNow(gardenId)}
            className="rounded-full bg-blue-600 px-2 py-1 text-[10px] font-bold text-white active:bg-blue-700"
          >
            Sync
          </button>
        </div>
      </header>

      {/* Main content - full bleed map */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {mode === 'planting' ? (
          <>
            {/* Map takes all available space */}
            <div className="flex-1 min-h-0">
              <GardenCanvas gardenId={gardenId} />
            </div>
            {/* Bottom sheet for targets - collapsible */}
            <div className="flex-none border-t border-slate-300 bg-white max-h-[30vh] overflow-auto">
              <TargetsPanel gardenId={gardenId} />
            </div>
          </>
        ) : (
          <>
            <div className="flex-1 min-h-0">
              <AreaLayoutCanvas gardenId={gardenId} activeAreaId={activeAreaId} onActiveAreaChange={setActiveAreaId} />
            </div>
            <div className="flex-none border-t border-slate-300 bg-white max-h-[40vh] overflow-auto">
              <div className="p-2">
                <AreaList gardenId={gardenId} activeAreaId={activeAreaId} onActiveAreaChange={setActiveAreaId} />
              </div>
              <div className="border-t border-slate-200 p-2">
                <BedsInAreaPanel gardenId={gardenId} activeAreaId={activeAreaId} />
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default App;
