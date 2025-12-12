import { useEffect, useState } from 'react';

export type AppSettings = {
  sunMode: boolean;
  textScale: number;
  reduceMotion: boolean;
};

const STORAGE_KEY = 'sfg-settings';

const defaults: AppSettings = {
  sunMode: true,
  textScale: 1.15,
  reduceMotion: true,
};

const load = (): AppSettings => {
  if (typeof localStorage === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
};

const persist = (settings: AppSettings) => {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
};

const applyToDocument = (settings: AppSettings) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--text-scale', settings.textScale.toString());
  root.dataset.sunMode = settings.sunMode ? 'on' : 'off';
  root.dataset.reduceMotion = settings.reduceMotion ? 'on' : 'off';
};

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(load());

  useEffect(() => {
    persist(settings);
    applyToDocument(settings);
  }, [settings]);

  const update = (patch: Partial<AppSettings>) => setSettings((prev) => ({ ...prev, ...patch }));

  return {
    settings,
    setSettings: update,
    toggleSunMode: () => update({ sunMode: !settings.sunMode }),
    setTextScale: (scale: number) => update({ textScale: Math.max(1, Math.min(1.6, scale)) }),
    setReduceMotion: (value: boolean) => update({ reduceMotion: value }),
  } as const;
}
