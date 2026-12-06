# SevaSaathi — Living Spec

Inclusive hyperlocal service & employment marketplace.
- Phase 1 (done): landing + dashboard layouts, Express foundation.
- Module 2 (done): authentication, role-based authorization, admin dashboard, worker & customer management.
- Module 3 (done): worker discovery + booking + price negotiation + Twilio IVR (see below).
- Module 4 (done): per-booking chat, admin IVR call log page, admin bookings page, admin reports page.
- Module 5 (done): in-app notifications (bell + full feed, customer & worker), self-service profile editing
  (customer: name/phone/area + password; worker: profile fields + password), see below.
- Module 6 (done): profile photo upload (Emergent Object Storage), email alerts on every notification
  (Emergent Managed Resend), worker earnings page (computed from completed bookings, no real payouts),
  worker online/offline toggle + availability page, service-tile browsing fixed (was a "Phase 2" stub).
- Module 7 (done): worker profile photo shown on booking/search cards, customer star ratings on
  completed bookings (see below).
- Not built yet: real payments/payouts, push notifications (mobile), admin-side email.

## Module 7 detail
- Worker photo on cards: BookingWorkerSummary and the GET /api/workers/search response both now
  include `picture` (looked up from the worker's linked User.picture via a nested populate /
  manual lookup — WorkerProfile itself has no picture field). Shown via shared WorkerAvatar
  component (photo, or initials if none) in FindWorkers results and CustomerBookings cards.
- Ratings: Booking gains `rating` (1-5, null until rated), `ratingComment`, `ratedAt`. POST
  /api/bookings/:id/rating (customer only, booking must be status="completed", upsert — can be
  resubmitted). GET /api/workers/search aggregates `ratingAvg`/`ratingCount` per worker from rated
  completed bookings and returns them alongside each result; shown as a star badge next to the
  worker's name. RateBookingDialog on a completed CustomerBookings card: unrated → "Rate this
  worker" button opens a star-picker + optional comment; already rated → a compact read-only
  stars + comment display.

## Module 6 detail
- Profile photo: POST /api/auth/me/avatar (multipart `avatar`, 3MB max, jpeg/png/webp) uploads to
  Emergent Managed Object Storage (services/storage.service.js, keyed by EMERGENT_LLM_KEY) at
  `sevasaathi/avatars/{userId}/{uuid}.ext`; User.avatarPath stores the path, User.picture is set to
  `/api/users/:id/avatar?v=timestamp` (cache-busted) which is a PUBLIC route (GET /api/users/:id/avatar)
  that streams the bytes back — any role can view another user's photo (worker photo shown to customers).
  Degrades to 503 "not available" if EMERGENT_LLM_KEY is missing — never fakes a successful upload.
- Email alerts: services/email.service.js sends via Emergent Managed Resend (EMERGENT_EMAIL_KEY,
  EMAIL_FROM_NAME=SevaSaathi in backend/.env). notify() in notification.service.js creates the in-app
  Notification first, then best-effort emails the user — a missing/failed key only skips the email
  (logged once), the in-app notification and the rest of the request are never affected.
  EMERGENT_EMAIL_KEY was requested via the secrets flow; not yet present in this environment, so email
  sends currently no-op with a log line until it's provisioned.
- Worker earnings: GET /api/workers/me/earnings sums `offeredPrice` across the worker's own `completed`
  bookings (total, this-month, 10 most recent) — a demo figure, not a real payout (no payment processor
  is wired up). Page at /worker/earnings.
- Availability: WorkerProfile.isOnline (default true). PATCH /api/workers/me/availability {isOnline}
  is the quick toggle (dashboard header + /worker/availability page); the weekly days/shift schedule on
  the same page reuses PATCH /api/workers/me/profile. isOnline does NOT gate search/booking eligibility
  (that's still verificationStatus+activationStatus) — it's shown to customers as an "Online now" badge.
- Browsing fix: clicking a service tile (ServiceGrid) now navigates to
  /customer/find-workers?category=...&area=... instead of a "coming in Phase 2" toast; "View All" under
  Popular Services goes to /customer/find-workers with no category filter (browses every category).

## Notifications (Module 5)
- `Notification` {user, type (booking_created|booking_accepted|booking_rejected|booking_countered|
  booking_completed|booking_cancelled|new_message), title, body, booking|null, read}. Created via the
  fire-and-forget `notify()` helper in services/notification.service.js — never throws into the caller.
  No-ops when the target has no User account (basic-phone workers; they're reached by IVR/call instead).
- Triggers: booking create → notifies the smartphone worker; worker accept/reject/complete → notifies
  customer; worker/customer counter-offer → notifies the other side; cancel → notifies worker; any chat
  message → notifies the other party.
- Endpoints: GET /api/notifications (own, paginated, returns {items,total,page,limit,unread}),
  PATCH /api/notifications/:id/read, PATCH /api/notifications/read-all. All require auth, scoped to req.user._id.
- Frontend: bell icon (NotificationBell, polls every 15s) in the customer + worker top bars, plus a full
  list page at /customer/notifications and /worker/notifications (shared NotificationsFeed component).

## Profile editing (Module 5)
- PATCH /api/auth/me {name?,phone?,area?} — customer or worker edits their own User row.
- PATCH /api/auth/me/password {currentPassword,newPassword} — 401 if wrong current password, 400 if the
  account has no password (Google-only).
- PATCH /api/workers/me/profile {fullName?,skills?,experienceYears?,location?,preferredLanguage?,availability?}
  — edits an already-completed WorkerProfile. Phone and serviceCategory are immutable after registration.
- Frontend pages: /customer/profile, /worker/profile (both reachable from the sidebar "Profile" item and
  the user-chip dropdown).

## Infra note — MIGRATED from Node/Express to Python/FastAPI (deployment compatibility)
Emergent's FARM deployment image runs `uvicorn server:app` from `/app/backend` — it does not run
a standalone Express app, so the original Node backend could never go live (CrashLoopBackOff:
`Could not import module "server"`). The backend was rewritten 1:1 in FastAPI, **same MongoDB
data, same collections/field names, same API routes/response shapes** — no data migration, no
frontend changes. The old `backend/src/*` Node tree is left in place untouched as historical
reference only; it is no longer run by anything.
- Entry point: `backend/server.py` (`app = FastAPI()`, `api_router = APIRouter(prefix="/api")`,
  `app.include_router(api_router)` last). Routers in `backend/routers/*.py`, Pydantic request
  models in `backend/models/*.py`, shared logic (db, auth/sessions, serializers, booking/IVR/
  email/storage/twilio services) in `backend/lib/*.py`.
- Sandbox supervisor program is now `backend` (`/etc/supervisor/conf.d/backend.conf`,
  `uvicorn server:app --port 8001 --reload`), replacing the old `api` (Node) program.
- IDs stay Mongo `ObjectId` stringified as `"id"` (NOT the template's uuid4 default) — required
  to keep reading/writing the pre-existing WorkerProfile/Booking/User/etc. documents without a
  migration. Collection names (`users`, `workerprofiles`, `bookings`, `messages`,
  `notifications`, `calllogs`, `servicecategories`, `sessions`) are unchanged from Mongoose's
  defaults.
- Mongo config: `MONGO_URL`/`DB_NAME` (platform-injected in production) read first, falling back
  to the legacy `MONGODB_URI`/`MONGODB_FALLBACK_URI`/`MONGODB_DB_NAME` names, then a local
  `mongodb://localhost:27017` default — so the same `backend/.env` works in this sandbox AND the
  production Atlas instance picks up automatically via `MONGO_URL`/`DB_NAME` with no code change.
- Bcrypt password hashes are interoperable (the bcrypt algorithm is implementation-agnostic) —
  every existing account's password still works with no reset.
- Twilio: ported to the official `twilio` Python SDK (`lib/twilio_service.py`,
  `routers/twilio_webhooks.py`); signature verification, TwiML voice flow, call-status
  normalization and the atomic accept/reject race-guard are unchanged.
- Backend tests: `backend/tests/test_tscheck_exotel_*.py` (stale from before the Twilio swap —
  referenced a nonexistent shared-secret `?token=` scheme) were replaced by
  `test_tscheck_twilio_webhooks.py`; `test_tscheck_admin_calls.py` no longer depends on injecting
  a row through a webhook. All 26 backend tests pass against this FastAPI backend.

## Stack (user-mandated, as migrated)
- Frontend: React 19 + Vite + TypeScript + Tailwind v4 + shadcn/ui (`/app/frontend`, port 3000, `/api` proxied to 8001) — UNCHANGED.
- Backend: **Python 3.11 + FastAPI + motor (async MongoDB) + Pydantic v2** (`/app/backend`, port 8001),
  supervisor program `backend`. Passwords: `bcrypt` (12 rounds, same as before).
- DB: `MONGO_URL`/`DB_NAME` (production Atlas, platform-injected) else local mongod in this sandbox
  (`mongodb://localhost:27017`, db `sevasaathi`) — same data the Node backend used.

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
PATCH /api/admin/workers/:id/status · GET /api/admin/customers · PATCH /api/admin/customers/:id/status ·
GET /api/admin/calls · GET /api/admin/bookings?status&page&limit · GET /api/admin/reports (bookingsByStatus,
14-day bookingsTrend, callStats {total,completed,failed,successRate}, top 5 topWorkers by completedCount)

## Per-booking chat
- Message {booking, by: customer|worker, text, createdAt}. GET/POST /api/bookings/:id/messages — open to
  either party of that booking (ownership checked in message.controller.js loadOwnedBooking(), 404 for
  anyone else). No standalone inbox — chat only exists inside a booking's "Message" button
  (components/common/MessageThread.tsx), polling every 5s while the dialog is open.

## Booking + price negotiation
- Discovery: GET /api/workers/search?serviceCategory=&area= — public, no sign-in required. Returns only
  verificationStatus=verified + activationStatus=active WorkerProfile docs, both channels.
- Booking {customer(User), worker(WorkerProfile), serviceCategory, area, notes, offeredPrice (price currently
  "on the table"), scheduledDate, status: pending|negotiating|accepted|rejected|completed|cancelled, round
  (1-3), lastOfferBy: customer|worker (whose offer is on the table — the OTHER party must respond),
  negotiationHistory: [{by, price, note, at}], respondedAt, completedAt, cancelledAt, ivrStatus, ivrCallSid}.
- POST /api/bookings (customer) — books a worker of either channel; 400 if not verified+active. The initial
  offeredPrice (if given) is round 1 of negotiationHistory, lastOfferBy="customer".
- GET /api/bookings/me (customer) / GET /api/bookings/worker (worker) — `worker`/`customer` populated to a
  small summary.
- PATCH /api/bookings/:id/status (worker) — body `{status: accepted|rejected|completed}`. accept/reject only
  when it's the customer's offer on the table (lastOfferBy=customer) and status is pending/negotiating;
  complete only from accepted. Uses an atomic conditional `findOneAndUpdate` (status+lastOfferBy in the
  filter) so a race between the app and an IVR webhook can never double-apply a decision.
- POST /api/bookings/:id/counter (worker, body `{price, note?}`) — counters the customer's current offer;
  400 if round already at MAX_NEGOTIATION_ROUNDS (3) or it isn't the worker's turn.
- POST /api/bookings/:id/respond (customer, body `{action: accept|reject|counter, price?, note?}`) —
  responds to the worker's counter-offer; same round cap.
- PATCH /api/bookings/:id/cancel (customer) — only from pending/negotiating/accepted.
- Negotiation caps at 3 total offers (initial + up to 2 counters); the responder at round 3 can only
  accept/reject, not counter again.

## Twilio IVR (outbound job-offer calls + inbound registration-assistance calls)
- Twilio is used ONLY for IVR voice calls — never SMS/WhatsApp. Config (via platform secrets, not
  committed to .env): `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, plus
  `PUBLIC_APP_URL`/`APP_URL` already in backend/.env. **No Twilio account is configured yet** — the
  user skipped the secrets prompt, so `isTwilioConfigured()` is false and every IVR attempt records
  `ivrStatus="not_configured"` + a failed CallLog row. Nothing is ever faked as a successful call.
  (Was built on Exotel through Module 3; switched to Twilio per user request — Exotel code removed.)
- backend/src/services/twilio.service.js — `placeJobOfferCall({booking, worker})` calls
  `client.calls.create()`. Unlike Exotel's App Bazaar, the ENTIRE voice flow (job details read aloud +
  keypad capture) is generated as TwiML in this app — no external IVR builder/flow IDs needed.
  `sayLanguageFor(preferredLanguage)` maps the worker's language (Marathi/Hindi/English/Gujarati/
  Kannada/Tamil/Telugu/Bengali) to a Twilio `<Say>` language code, defaulting to English.
- When a booking is created for a `channel=basic_phone` worker, `maybeTriggerIvr()` (in
  booking.controller.js) automatically calls them (smartphone workers are notified in-app only).
- POST /api/webhooks/twilio/voice — TwiML: says the job category/area/price, then `<Gather numDigits=1>`
  posting to /gather. POST /api/webhooks/twilio/gather — digit "1"=accept/"2"=reject ->
  `applyWorkerDecision()` (same atomic function the authenticated accept/reject route uses).
  POST /api/webhooks/twilio/status — call-status callbacks; updates CallLog + the booking's `ivrStatus`.
  POST /api/webhooks/twilio/inbound — logs a basic-phone worker's direct call asking for registration
  help (admin-assisted registration via POST /api/admin/workers stays the actual registration path;
  point the Twilio number's "A call comes in" webhook at this URL in the Twilio Console).
- All four webhooks verify Twilio's `X-Twilio-Signature` header against `TWILIO_AUTH_TOKEN` (fail
  closed: 403 if the token is unset or the signature doesn't match) — no shared query-token scheme.
- CallLog model (backend/src/models/CallLog.js) stores every call (queued/failed/completed/etc, with
  failureReason) — unchanged by the Exotel->Twilio swap. GET /api/admin/calls + /admin/calls page.

## Frontend routes
/ · /login · /register(?role=worker) · /register/proxy · /admin/login · /auth/callback (Google return)
/customer, /customer/find-workers (search + book, both channels now bookable), /customer/bookings (full
list + negotiate/cancel) (customer)
/worker, /worker/bookings (full list + accept/reject/counter/complete), /worker/onboarding (worker)
/proxy, /proxy/workers, /proxy/workers/new, /proxy/bookings, /proxy/activity (proxy representative)
/admin, /admin/workers, /admin/workers/new, /admin/proxies, /admin/customers, /admin/bookings, /admin/calls, /admin/reports (admin). ProtectedRoute redirects wrong roles to their own home.

## Proxy-Powered Participation (Non-Smartphone Workers)
- Actual workers without smartphones retain their own identities, skills, ratings, and job records.
- Trusted proxies register at `/register/proxy` and manage linked workers under `/proxy`.
- Requests include worker consent (`verbal_confirmed`, `written_form`, `phone_verified`) and require Admin approval at `/admin/proxies`.
- Proxies can update permitted worker profile fields, toggle availability, and record genuine decisions on job requests.
- All actions are logged immutably in `/api/proxy/activity`.

## Hyperlocal 25 KM Location-Based Discovery
- Location data supports GPS coordinates via browser geolocation and fallback local geocoding covering Mumbai, Thane, Kalyan, Dombivli, and MMR PIN codes.
- Distances are calculated using the Haversine formula (`lib/geo.py`).
- GET `/api/workers/search` sorts by nearest distance and filters within 25 KM by default, with an expandable radius option for edge locations.
- Distance badges and proxy representative notes are rendered on worker cards and bookings.
- Worker sidebar: single "Bookings" nav item (previously two items pointing at the same route — fixed,
  that was causing a double-highlight glitch).
- Shared `NegotiationPanel` + `NegotiationHistory` (components/common/NegotiationPanel.tsx) render the
  accept/reject/counter UI and offer trail on both /customer/bookings and /worker/bookings.
