# sfg

Mono repo for Square Foot Gardener

- Frontend: React + Vite + Tailwind (frontend)
- Backend: Convex functions (convex)
- Shared: TypeScript types (packages/shared)

## Getting started

1. Install pnpm (>=8).
2. Install deps: `pnpm install`
3. Configure frontend env: copy `frontend/.env.example` → `frontend/.env.local` and set `VITE_CONVEX_URL`.
4. Run Convex dev server: `pnpm dev:convex`
5. Run frontend dev server: `pnpm dev:frontend`
