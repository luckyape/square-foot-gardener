const VERSION = 'v2';
const APP_SHELL_CACHE = `app-shell-${VERSION}`;
const RUNTIME_CACHE = `runtime-${VERSION}`;

const APP_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/styles.css',
  '/data.js',
  '/app.js',
  '/offline.html',
  '/manifest.webmanifest'
];

const REMOTE_API = null;
const DB_NAME = 'pwa-db';
const DB_VERSION = 1;
const STORE_NOTES = 'notes';

function idbPromisify(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        const store = db.createObjectStore(STORE_NOTES, { keyPath: 'id' });
        store.createIndex('by_updatedAt', 'updatedAt');
        store.createIndex('by_syncStatus', 'syncStatus');
      } else {
        const store = req.transaction.objectStore(STORE_NOTES);
        if (!store.indexNames.contains('by_updatedAt')) store.createIndex('by_updatedAt', 'updatedAt');
        if (!store.indexNames.contains('by_syncStatus')) store.createIndex('by_syncStatus', 'syncStatus');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getPendingNotesFromIDB() {
  const db = await openDB();
  const tx = db.transaction(STORE_NOTES, 'readonly');
  const idx = tx.objectStore(STORE_NOTES).index('by_syncStatus');
  const pending = await idbPromisify(idx.getAll('pending'));
  return pending;
}

async function writeBackNote(note) {
  const db = await openDB();
  const tx = db.transaction(STORE_NOTES, 'readwrite');
  tx.objectStore(STORE_NOTES).put(note);
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function purgeNote(id) {
  const db = await openDB();
  const tx = db.transaction(STORE_NOTES, 'readwrite');
  tx.objectStore(STORE_NOTES).delete(id);
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function syncNotes() {
  const pending = await getPendingNotesFromIDB();
  for (const n of pending) {
    // If no remote, simply reconcile locally
    if (!REMOTE_API) {
      if (n.deleted) {
        await purgeNote(n.id);
      } else {
        n.syncStatus = 'synced';
        await writeBackNote(n);
      }
      continue;
    }
    try {
      const endpoint = `${REMOTE_API}/notes${n.remoteId ? '/' + encodeURIComponent(n.remoteId) : ''}`;
      let res;
      if (n.deleted) {
        // DELETE existing only if remoteId exists
        if (n.remoteId) {
          res = await fetch(endpoint, { method: 'DELETE' });
          if (!res.ok) throw new Error('Failed to delete');
        }
        await purgeNote(n.id);
      } else if (!n.remoteId) {
        res = await fetch(`${REMOTE_API}/notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: n.text, updatedAt: n.updatedAt, clientId: n.id }),
        });
        if (!res.ok) throw new Error('Failed to create');
        const json = await res.json().catch(() => ({}));
        n.remoteId = json.id || n.remoteId || null;
        n.syncStatus = 'synced';
        await writeBackNote(n);
      } else {
        res = await fetch(endpoint, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: n.text, updatedAt: n.updatedAt }),
        });
        if (!res.ok) throw new Error('Failed to update');
        n.syncStatus = 'synced';
        await writeBackNote(n);
      }
    } catch (err) {
      // leave as pending or mark error. For now keep 'pending' for retry
      // Optionally: set syncStatus = 'error'
    }
  }
  const db = await openDB();
  const tx = db.transaction(STORE_NOTES, 'readonly');
  const idx = tx.objectStore(STORE_NOTES).index('by_syncStatus');
  const pendingAfter = await idbPromisify(idx.getAllKeys('pending'));
  const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of clientsList) {
    client.postMessage({ type: 'sync-complete', pendingCount: (pendingAfter || []).length });
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then((cache) => {
      const requests = APP_SHELL_ASSETS.map((u) => new Request(u, { cache: 'reload' }));
      return cache.addAll(requests);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== APP_SHELL_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'notes-sync') {
    event.waitUntil(syncNotes());
  }
});

self.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.type === 'sync-now') {
    event.waitUntil(syncNotes());
  }
});

async function cacheFirst(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    return cached;
  }
}

async function networkFirstForNavigation(event) {
  try {
    const preloadResponse = await event.preloadResponse;
    if (preloadResponse) return preloadResponse;

    const networkResponse = await fetch(event.request);
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(event.request, networkResponse.clone());
    return networkResponse;
  } catch (error) {
    const cache = await caches.open(APP_SHELL_CACHE);
    const cached = await cache.match(event.request) || (await cache.match('/index.html'));
    return cached || cache.match('/offline.html');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstForNavigation(event));
    return;
  }

  const destination = request.destination;
  if (['style', 'script', 'worker', 'font'].includes(destination)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (destination === 'image') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(RUNTIME_CACHE);
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((response) => {
            if (response && response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => undefined);
        return cached || fetchPromise || caches.match('/offline.html');
      })()
    );
    return;
  }

});
