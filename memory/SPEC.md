# SevaSaathi — Living Spec (Phase 1)

Inclusive hyperlocal service & employment marketplace. Phase 1 = UI layouts + backend foundation only.
No auth, worker discovery, booking, negotiation, notifications or Exotel IVR yet.

## Stack (user-mandated)
- Frontend: React 19 + Vite + TypeScript + Tailwind v4 + shadcn/ui (`/app/frontend`, port 3000, `/api` proxied to 8001)
- Backend: Node.js + Express 4 + Mongoose (`/app/backend`, port 8001) — the template's Python backend was removed.
  Runs under supervisor program `api` (`/etc/supervisor/conf.d/sevasaathi_api.conf`, `node --watch src/server.js`).
  Template program `backend` (uvicorn) is stopped and has nothing to run.
- DB: MongoDB Atlas via `MONGODB_URI` secret (injected env), db name `MONGODB_DB_NAME` (default `sevasaathi`).

## Routes (frontend)
- `/` landing (hero, services from API, how it works, about, get-started role cards)
- `/customer` customer dashboard (Raj — sample), `/worker` worker dashboard (Suresh — sample), `/admin` Add Worker screen
- Phase-1 preview switcher bar on every page (Landing/Customer/Worker/Admin) + API/DB status dot
- Unbuilt actions (Login, Search Workers, Negotiate, Accept, Register Worker, non-Dashboard sidebar items) show a
  "coming in Phase 2" toast — nothing is saved.

## API (all under /api, envelope `{success, data}` / errors `{success:false, error:{message,status}}`)
- `GET /api/` – info
- `GET /api/health` – `{status: ok|degraded, database:{state,name,configured}}`
- `GET /api/service-categories` – active categories (503 if DB down)
- `GET /api/service-categories/:slug` – 404 if missing

## Data model
- `ServiceCategory {slug(unique), name, description, icon, color, sortOrder, isActive, timestamps}` — 6 rows auto-seeded
  (idempotent upsert) on DB connect: maid-services, cleaning, plumbing, electrical, carpentry, painting.

## Placeholder data
`frontend/src/data/placeholders.ts` — dashboard names, stats, job requests, locations; UI marks them "Sample data".

## Known state
- Atlas currently rejects the saved MONGODB_URI ("bad auth"); app degrades gracefully (service grid shows an
  "unavailable" notice). Verified the full DB path against local Mongo.
