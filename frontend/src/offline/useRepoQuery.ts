import { useEffect, useState, type DependencyList } from 'react';
import { liveQuery } from './storage';

export function useRepoQuery<T>(queryFn: () => Promise<T> | T, deps: DependencyList = []) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<unknown>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    const subscription = liveQuery(queryFn).subscribe({
      next: (value) => {
        if (cancelled) return;
        setData(value);
        setStatus('ready');
      },
      error: (err) => {
        if (cancelled) return;
        setError(err);
        setStatus('error');
      },
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, deps);

  return { data, error, status } as const;
}
