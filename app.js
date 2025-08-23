(function () {
  const netStatusEl = document.getElementById('netStatus');
  const installBtn = document.getElementById('installBtn');
  const pingBtn = document.getElementById('pingBtn');
  const pingOut = document.getElementById('pingOut');
  const noteForm = document.getElementById('noteForm');
  const noteInput = document.getElementById('noteInput');
  const notesList = document.getElementById('notesList');
  const unsyncedCountEl = document.getElementById('unsyncedCount');
  const syncBtn = document.getElementById('syncBtn');

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          if ('navigationPreload' in reg) {
            reg.navigationPreload.enable().catch(() => {});
          }
          console.log('[SW] registered', reg.scope);
        })
        .catch((err) => console.warn('[SW] registration failed', err));
    });
  }

  function updateStatus() {
    netStatusEl.textContent = navigator.onLine ? 'online' : 'offline';
    netStatusEl.style.color = navigator.onLine ? '#8cffb7' : '#ff9f9f';
    if (navigator.onLine && window.DataLayer?.requestSync) {
      window.DataLayer.requestSync();
    }
  }
  window.addEventListener('online', updateStatus);
  window.addEventListener('offline', updateStatus);
  updateStatus();

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });
  installBtn?.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    installBtn.disabled = true;
    deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } finally {
      deferredPrompt = null;
      installBtn.hidden = true;
    }
  });

  pingBtn?.addEventListener('click', async () => {
    pingBtn.disabled = true;
    pingOut.textContent = 'Loading…';
    try {
      const res = await fetch('https://jsonplaceholder.typicode.com/todos/1', { mode: 'cors' });
      const json = await res.json();
      pingOut.textContent = JSON.stringify(json, null, 2);
    } catch (err) {
      pingOut.textContent = 'Network request failed (likely offline).';
    } finally {
      pingBtn.disabled = false;
    }
  });

  async function refreshNotesUI() {
    try {
      const [notes, pending] = await Promise.all([
        window.DataLayer.getAllNotes(),
        window.DataLayer.getPendingCount(),
      ]);
      unsyncedCountEl.textContent = String(pending);
      notesList.innerHTML = '';
      for (const n of notes) {
        const li = document.createElement('li');
        const left = document.createElement('div');
        left.style.flex = '1';
        left.innerHTML = `<div>${escapeHTML(n.text)}</div><div class="meta">${new Date(n.updatedAt).toLocaleString()}${n.syncStatus !== 'synced' ? ' • pending' : ''}</div>`;
        const actions = document.createElement('div');
        actions.className = 'actions';
        const del = document.createElement('button');
        del.className = 'btn-outline';
        del.textContent = 'Delete';
        del.addEventListener('click', async () => {
          await window.DataLayer.softDeleteNote(n.id);
          refreshNotesUI();
        });
        actions.appendChild(del);
        li.appendChild(left);
        li.appendChild(actions);
        notesList.appendChild(li);
      }
    } catch (e) {
      console.warn('Failed to refresh notes', e);
    }
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  noteForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = noteInput.value.trim();
    if (!text) return;
    noteInput.value = '';
    await window.DataLayer.putNote({ text });
    refreshNotesUI();
  });

  syncBtn?.addEventListener('click', async () => {
    await window.DataLayer.requestSync();
    // Give SW a moment and refresh soon after
    setTimeout(refreshNotesUI, 500);
  });

  window.addEventListener('load', refreshNotesUI);
  navigator.serviceWorker?.addEventListener('message', (event) => {
    const msg = event.data;
    if (msg && msg.type === 'sync-complete') {
      refreshNotesUI();
    }
  });
})();
