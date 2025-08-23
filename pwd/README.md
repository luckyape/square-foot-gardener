PWA mobile‑first offline scaffold

What you get
- Mobile‑first UI scaffold (index.html, styles.css)
- Installable PWA foundation (manifest, service worker registration)
- Offline support with app‑shell precaching and navigation fallback
- Minimal dev server for correct MIME types

Offline‑first data layer
- IndexedDB‑backed notes example (data.js) with CRUD
- Outbox model via syncStatus on each record
- Background Sync integration when available; manual/fallback sync via postMessage
- SW (sw.js) processes pending changes and marks them synced; can be wired to a real API

Run locally
Option A: Python server (recommended here)
- Python 3.8+
- Start: python3 scripts/serve.py
- Open http://localhost:8080

Option B: Any static server
- Ensure the following MIME types are correct:
  - .webmanifest => application/manifest+json
  - .js => text/javascript
- Serve at site root so service worker scope is '/'.

Option C: Cloudflare Pages local dev via Wrangler
- Install Wrangler: npm i -g wrangler
- Run: wrangler pages dev .
- Open the local URL, which honors _headers and _redirects like Pages

Deploy to Cloudflare Pages
Quickest path (no build):
- Push this repo to your Git provider
- In Cloudflare Pages, create a new project and connect the repo
- Framework preset: None
- Build command: None
- Build output directory: .
- Deploy

Files for Pages behavior:
- _headers sets correct content type for manifest and no-cache for sw.js
- _redirects provides SPA navigation fallback to /index.html

Note: For true install prompts on Android, the SVG icon is included and should work. For broader install support (including iOS home screen), add PNG icons at icons/icon-192.png and icons/icon-512.png and optionally an apple-touch-icon PNG.

Add icons
- Put PNG icons into icons/ as icon-192.png and icon-512.png (or adjust manifest.webmanifest)
- Re‑load the page to pick them up. For a true installable PWA, Lighthouse requires at least 192 and 512 sizes.

How offline works
- On first load, the service worker caches the app shell: HTML, CSS, JS, manifest, and offline.html
- For navigations, it tries the network first and falls back to cached pages or offline.html when offline
- For static CSS/JS it serves from cache first
- For images it uses a stale‑while‑revalidate approach

How data sync works
- Notes are stored locally in IndexedDB immediately and marked syncStatus: 'pending'
- The app requests a background sync and also asks the SW to attempt a sync immediately if online
- The service worker reads pending notes and either:
  - If REMOTE_API is configured, pushes creates/updates/deletes to your backend and marks them synced
  - If REMOTE_API is not set (default), it reconciles locally: marks updates as synced and purges deleted notes so the demo works completely offline
- When sync finishes, the SW notifies all clients so the UI updates the unsynced count

Customize
- Edit sw.js to tweak caching strategy
- Add routes and pages; keep them link‑navigable so the SW can provide fallback
- Consider adding Workbox if you want advanced runtime strategies
 - To enable real server sync, set REMOTE_API in sw.js to your backend base URL and implement endpoints:
   - POST   /notes        { text, updatedAt, clientId } -> { id }
   - PUT    /notes/:id    { text, updatedAt }
   - DELETE /notes/:id
