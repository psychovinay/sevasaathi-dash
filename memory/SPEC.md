# SevaSaathi — Living Spec

Inclusive hyperlocal service & employment marketplace.
- Phase 1 (done): landing + dashboard layouts, Express foundation.
- Module 2 (done): authentication, role-based authorization, admin dashboard, worker & customer management.
- Module 3 (done): worker discovery + booking (see "Booking" below).
- Not built yet: price negotiation (counter-offers beyond the initial offered price), notifications, Exotel IVR calls,
  earnings/payments.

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

## Booking
- Discovery: GET /api/workers/search?serviceCategory=&area= — public, no sign-in required. Returns only
  verificationStatus=verified + activationStatus=active WorkerProfile docs. `channel=smartphone` workers are
  bookable in-app; `channel=basic_phone` workers show a phone number to call directly (not bookable, no IVR yet).
- Booking {customer(User), worker(WorkerProfile), serviceCategory, area, notes, offeredPrice, scheduledDate,
  status: pending|accepted|rejected|completed|cancelled, respondedAt, completedAt, cancelledAt}.
- POST /api/bookings (customer only) — books a `smartphone` worker; 400 if worker not verified+active or is
  `basic_phone`.
- GET /api/bookings/me (customer) — own bookings, `worker` field populated to a small summary (fullName, phone,
  serviceCategory, channel, location).
- GET /api/bookings/worker (worker) — bookings addressed to the signed-in worker's profile, `customer` field
  populated to a small summary (name, phone, location).
- PATCH /api/bookings/:id/status (worker) — body `{status: accepted|rejected|completed}`; accept/reject only from
  `pending`, complete only from `accepted`.
- PATCH /api/bookings/:id/cancel (customer) — only from `pending` or `accepted`.

## Frontend routes
/ · /login · /register(?role=worker) · /admin/login · /auth/callback (Google return)
/customer, /customer/find-workers (search + book), /customer/bookings (full list + cancel) (customer)
/worker, /worker/bookings (full list + accept/reject/complete), /worker/onboarding (worker)
/admin, /admin/workers, /admin/workers/new, /admin/customers (admin). ProtectedRoute redirects wrong roles to
their own home.
- Customer dashboard's search card picks a real service category (slug) + area, then navigates to
  /customer/find-workers; "My Bookings" preview shows the 3 most recent real bookings.
- Worker dashboard's "New Job Requests" shows up to 3 real pending bookings with real stats (pending/accepted/
  completed counts) — no sample data remains on either dashboard.
