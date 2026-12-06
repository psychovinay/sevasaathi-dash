# SevaSaathi — Living Spec

Inclusive hyperlocal service & employment marketplace.
- Phase 1 (done): landing + dashboard layouts, Express foundation.
- Module 2 (done): authentication, role-based authorization, admin dashboard, worker & customer management.
- Not built yet: worker discovery, booking, price negotiation, notifications, Exotel IVR calls.

## Stack (user-mandated)
- Frontend: React 19 + Vite + TypeScript + Tailwind v4 + shadcn/ui (`/app/frontend`, port 3000, `/api` proxied to 8001)
- Backend: Node.js + Express 4 + Mongoose + zod + bcryptjs (`/app/backend`, port 8001), supervisor program `api`
  (`/etc/supervisor/conf.d/sevasaathi_api.conf`). Template program `backend` (uvicorn) is stopped/unused.
- DB: `MONGODB_URI` (Atlas secret) → falls back to `MONGODB_FALLBACK_URI` (local) if Atlas fails. Currently on LOCAL
  (Atlas: bad auth). Atlas connections force `authSource=admin`.

## Auth
- Server-side sessions: random token in httpOnly Secure SameSite=Lax cookie `ss_session`; only SHA-256 hash stored in
  `sessions` (TTL index). 7-day lifetime (`SESSION_TTL_DAYS`). Passwords bcrypt (12 rounds).
- Roles: customer, worker (smartphone only), admin. Basic-phone workers have NO user account.
- Endpoints: POST /api/auth/register/customer, POST /api/auth/register/worker, POST /api/auth/login (customer/worker
  only; admin → 403), POST /api/auth/admin/login (admin only), POST /api/auth/google {session_id, role},
  GET /api/auth/me (200 {data:null} when signed out), POST /api/auth/logout.
- Google: Emergent-managed; new accounts get the role chosen on the button (customer/worker); admins can't use Google.
  Google workers complete profile at /worker/onboarding (POST /api/workers/me/profile).
- Deactivated customers can't log in; deactivation revokes all their sessions.
- Admin created only via `yarn create-admin` (see memory/test_credentials.md).

## Data model
- User {name, email(unique partial), phone, passwordHash(select:false), role, authProviders[], picture, location.area,
  isActive, lastLoginAt}
- WorkerProfile {user|null, channel smartphone|basic_phone, fullName, phone(unique, +91XXXXXXXXXX), skills[],
  serviceCategory(slug), experienceYears, location{area,city,pincode}, preferredLanguage, availability{days[],shift},
  ivrEnabled (true iff basic_phone), verificationStatus pending|verified|rejected, activationStatus active|inactive,
  registeredBy self|admin, registeredByAdmin, verifiedAt}
  Rule: activation=active only when verified; un-verifying/rejecting forces inactive.
- ServiceCategory (6 seeded): maid-services, cleaning, plumbing, electrical, carpentry, painting.
- Session {tokenHash, user, expiresAt, userAgent}

## Admin API (all require admin session)
GET /api/admin/overview · GET/POST /api/admin/workers · GET /api/admin/workers/:id ·
PATCH /api/admin/workers/:id/status · GET /api/admin/customers · PATCH /api/admin/customers/:id/status

## Frontend routes
/ · /login · /register(?role=worker) · /admin/login · /auth/callback (Google return)
/customer (customer) · /worker, /worker/onboarding (worker) · /admin, /admin/workers, /admin/workers/new,
/admin/customers (admin). ProtectedRoute redirects wrong roles to their own home.
- Customer/worker dashboards still show sample stats/job requests (marked "Sample data") until booking modules.
