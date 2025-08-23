(function () {
  const DB_NAME = 'pwa-db';
  const DB_VERSION = 1;
  const STORE_NOTES = 'notes';

  function promisify(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  let dbPromise;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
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
    return dbPromise;
  }

  async function withStore(mode, fn) {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, mode);
      const store = tx.objectStore(STORE_NOTES);
      const ret = fn(store, tx);
      tx.oncomplete = () => resolve(ret);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  function uuid() {
    if (crypto && 'randomUUID' in crypto) return crypto.randomUUID();
    return ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c =>
      (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    );
  }

  async function getAllNotes() {
    return withStore('readonly', (store) => promisify(store.getAll())).then((rows) =>
      rows.filter((n) => !n.deleted).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    );
  }

  async function getPendingCount() {
    const db = await openDB();
    const tx = db.transaction(STORE_NOTES, 'readonly');
    const idx = tx.objectStore(STORE_NOTES).index('by_syncStatus');
    const req = idx.getAllKeys('pending');
    const keys = await promisify(req);
    return keys.length;
  }

  async function putNote({ id, text }) {
    const now = Date.now();
    const note = {
      id: id || uuid(),
      text: text || '',
      createdAt: now,
      updatedAt: now,
      deleted: false,
      remoteId: null,
      syncStatus: 'pending',
    };
    await withStore('readwrite', (store) => store.put(note));
    await requestSync();
    return note;
  }

  async function updateNote({ id, text }) {
    let updated;
    await withStore('readwrite', (store) => {
      const req = store.get(id);
      req.onsuccess = () => {
        const existing = req.result;
        if (!existing) return;
        const now = Date.now();
        existing.text = text;
        existing.updatedAt = now;
        existing.syncStatus = 'pending';
        updated = existing;
        store.put(existing);
      };
    });
    await requestSync();
    if (!updated) throw new Error('Note not found');
    return updated;
  }

  async function softDeleteNote(id) {
    await withStore('readwrite', (store) => {
      const req = store.get(id);
      req.onsuccess = () => {
        const existing = req.result;
        if (!existing) return;
        existing.deleted = true;
        existing.updatedAt = Date.now();
        existing.syncStatus = 'pending';
        store.put(existing);
      };
    });
    await requestSync();
  }

  // Request a background sync and/or ask the SW to try now.
  async function requestSync() {
    if (!('serviceWorker' in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      if ('sync' in reg) {
        try { await reg.sync.register('notes-sync'); } catch (e) {}
      }
      if (navigator.onLine) {
        if (navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'sync-now' });
        }
      }
    } catch (e) {
      // ignore
    }
  }

  window.DataLayer = {
    getAllNotes,
    getPendingCount,
    putNote,
    updateNote,
    softDeleteNote,
    requestSync,
  };
})();
