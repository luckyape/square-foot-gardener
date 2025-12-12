import { useEffect, useState } from 'react';
import { convexAdapter } from './convexAdapter';
import { repo } from './repo';
import { db, storage } from './storage';
import type { OutboxItem } from './schema';

export type SyncStatus = 'idle' | 'offline' | 'syncing' | 'error';

type SyncState = {
  status: SyncStatus;
  lastError?: string;
  lastSyncedAt?: number;
  pending: number;
  online: boolean;
};

const listeners = new Set<(state: SyncState) => void>();
let currentState: SyncState = { status: 'idle', pending: 0, online: true };

const now = () => Date.now();

const setState = (next: Partial<SyncState>) => {
  currentState = { ...currentState, ...next };
  listeners.forEach((fn) => fn(currentState));
};

const isOnline = () => (typeof navigator !== 'undefined' ? navigator.onLine : true);

const deepReplace = (value: any, find: string, replace: string): any => {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return value === find ? replace : value;
  if (Array.isArray(value)) return value.map((v) => deepReplace(v, find, replace));
  if (typeof value === 'object') {
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      next[k] = deepReplace(v, find, replace);
    }
    return next;
  }
  return value;
};

async function rewriteAreaId(localId: string, remoteId: string) {
  await storage.transaction(async () => {
    const area = await storage.get('areas', localId);
    if (area) {
      const updated = { ...area, id: remoteId, updatedAt: now() };
      await storage.remove('areas', localId);
      await storage.upsert('areas', updated);
    }

    const beds = await storage.query('beds', (b) => b.areaId === localId);
    for (const bed of beds) {
      await storage.upsert('beds', { ...bed, areaId: remoteId, updatedAt: now() });
    }

    const queue = await storage.query('outbox');
    for (const item of queue) {
      if (!item.payloadJson.includes(localId)) continue;
      const payload = JSON.parse(item.payloadJson);
      const replaced = deepReplace(payload, localId, remoteId);
      await storage.upsert('outbox', { ...item, payloadJson: JSON.stringify(replaced) });
    }
  });
}

async function applyOutbox(pending: OutboxItem[]) {
  for (const item of pending) {
    try {
      const result = await convexAdapter.applyOutboxItem(item);
      if (result?.remoteId && item.entityType === 'areas') {
        const payload = JSON.parse(item.payloadJson) as any;
        const areaId = payload?.area?.id as string;
        if (areaId && areaId.startsWith('local-')) {
          await rewriteAreaId(areaId, result.remoteId);
        }
      }
      await storage.remove('outbox', item.id);
      setState({ pending: currentState.pending - 1 });
    } catch (err) {
      const lastError = err instanceof Error ? err.message : 'Sync failed';
      await storage.upsert('outbox', {
        ...item,
        status: 'failed',
        retryCount: (item.retryCount ?? 0) + 1,
        lastError,
        updatedAt: now(),
      });
      setState({ status: 'error', lastError });
      throw err;
    }
  }
}

async function pullRemote(gardenId: string) {
  const garden = await repo.replaceWithRemote(gardenId);
  return garden;
}

export async function syncNow(gardenId: string) {
  const online = isOnline();
  setState({ online });
  if (!online) {
    setState({ status: 'offline' });
    return;
  }

  setState({ status: 'syncing' });
  const pending = await storage.query('outbox', (o) => o.status === 'pending' || o.status === 'failed');
  setState({ pending: pending.length });

  try {
    await applyOutbox([...pending].sort((a, b) => a.createdAt - b.createdAt));
    if (gardenId) {
      await pullRemote(gardenId);
    }
    setState({ status: 'idle', lastError: undefined, lastSyncedAt: now(), pending: 0 });
  } catch (err) {
    const lastError = err instanceof Error ? err.message : 'Sync failed';
    setState({ status: 'error', lastError });
  }
}

export function startSync(gardenId: string) {
  const handleOnline = () => syncNow(gardenId);
  const handleOffline = () => setState({ online: false, status: 'offline' });
  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  }
  syncNow(gardenId);
  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    }
  };
}

export function onSyncStateChange(cb: (state: SyncState) => void) {
  listeners.add(cb);
  cb(currentState);
  return () => {
    listeners.delete(cb);
  };
}

export function useSyncStatus() {
  const [state, set] = useState<SyncState>(currentState);
  useEffect(() => onSyncStateChange(set), []);
  return state;
}
