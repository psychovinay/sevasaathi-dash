// Hand-written mirrors of the Express API responses. Keep in sync with
// backend/src/models/* and backend/src/controllers/*.

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiErrorBody {
  success: false;
  error: { message: string; status: number; details?: { field: string; message: string }[] };
}

export type ServiceColor = "blue" | "purple" | "sky" | "amber" | "orange" | "indigo" | "green";

// backend/src/models/ServiceCategory.js
export interface ServiceCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  color: ServiceColor;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// backend/src/controllers/health.controller.js
export interface HealthStatus {
  status: "ok" | "degraded";
  service: string;
  version: string;
  database: {
    state: "disconnected" | "connected" | "connecting" | "disconnecting" | "unknown";
    name: string | null;
    configured: boolean;
    target: "atlas" | "local" | null;
  };
  timestamp: string;
}

// backend/src/models/User.js
export type Role = "customer" | "worker" | "admin" | "proxy";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  relationship?: string;
  organization?: string;
  authProviders: ("password" | "google")[];
  picture: string;
  location: { area: string; latitude?: number; longitude?: number };
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

// backend/src/models/WorkerProfile.js
export const LANGUAGES = ["Marathi", "Hindi", "English", "Gujarati", "Kannada", "Tamil", "Telugu", "Bengali"] as const;
export const WEEK_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const SHIFTS = ["morning", "afternoon", "evening", "full_day", "flexible"] as const;

export type Language = (typeof LANGUAGES)[number];
export type WeekDay = (typeof WEEK_DAYS)[number];
export type Shift = (typeof SHIFTS)[number];
export type WorkerChannel = "smartphone" | "basic_phone" | "proxy_managed";
export type VerificationStatus = "pending" | "verified" | "rejected";
export type ActivationStatus = "active" | "inactive";

export interface ProxySummary {
  proxyId?: string;
  proxyName: string;
  relationship: string;
  proxyPhone: string;
}

export interface WorkerProfile {
  id: string;
  user: string | null;
  channel: WorkerChannel;
  fullName: string;
  phone: string;
  skills: string[];
  serviceCategory: string;
  experienceYears: number;
  location: { area: string; city: string; pincode: string; latitude?: number; longitude?: number };
  preferredLanguage: Language;
  availability: { days: WeekDay[]; shift: Shift };
  isOnline: boolean;
  ivrEnabled: boolean;
  managedByProxy?: string | null;
  proxy?: ProxySummary | null;
  distanceKm?: number | null;
  // Only populated by GET /api/workers/search (not by /auth/me's embedded workerProfile).
  picture?: string | null;
  ratingAvg?: number | null;
  ratingCount?: number;
  verificationStatus: VerificationStatus;
  activationStatus: ActivationStatus;
  registeredBy: "self" | "admin" | "proxy";
  registeredByAdmin: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProxyAuthorizationItem {
  id: string;
  status: "pending" | "approved" | "rejected" | "revoked";
  relationship: string;
  consentGiven: boolean;
  consentMethod: string;
  notes?: string;
  approvedAt?: string | null;
  createdAt?: string | null;
  proxy?: AuthUser;
  worker?: WorkerProfile;
}

export interface ProxyActivityLog {
  id: string;
  action: string;
  details: string;
  worker?: string;
  booking?: string;
  createdAt: string;
}

// GET /api/auth/me and every login/register response
export interface MePayload {
  user: AuthUser;
  workerProfile: WorkerProfile | null;
}

// Request bodies (backend/src/validators/schemas.js)
export interface WorkerProfileInput {
  phone: string;
  skills: string[];
  serviceCategory: string;
  experienceYears: number;
  location: { area: string; city: string; pincode: string };
  preferredLanguage: Language | "";
  availability: { days: WeekDay[]; shift: Shift };
}

export interface RegisterCustomerInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
  area?: string;
}

export interface RegisterWorkerInput extends WorkerProfileInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export type AdminCreateWorkerInput = WorkerProfileInput & {
  fullName: string;
  verificationStatus: VerificationStatus;
  activationStatus: ActivationStatus;
} & ({ channel: "basic_phone" } | { channel: "smartphone"; email: string; password: string });

// GET /api/admin/overview
export interface AdminOverview {
  workers: { total: number; smartphone: number; basicPhone: number; pendingVerification: number; active: number };
  customers: { total: number; active: number };
  recentWorkers: WorkerProfile[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// backend/src/models/Booking.js
export type BookingStatus = "pending" | "negotiating" | "accepted" | "rejected" | "completed" | "cancelled";
export type OfferBy = "customer" | "worker";
export type IvrStatus =
  | "not_applicable"
  | "not_configured"
  | "queued"
  | "initiated"
  | "ringing"
  | "in-progress"
  | "completed"
  | "failed"
  | "no-answer"
  | "busy"
  | "unknown";

export interface NegotiationEntry {
  by: OfferBy;
  price: number;
  note: string;
  at: string;
}

export interface BookingWorkerSummary {
  id: string;
  fullName: string;
  phone: string;
  serviceCategory: string;
  channel: WorkerChannel;
  location: { area: string; city: string; pincode: string };
  picture: string | null;
  proxy?: ProxySummary | null;
}

export interface BookingCustomerSummary {
  id: string;
  name: string;
  phone: string;
  location: { area: string };
}

export interface Booking {
  id: string;
  serviceCategory: string;
  area: string;
  notes: string;
  offeredPrice: number | null;
  scheduledDate: string | null;
  status: BookingStatus;
  round: number;
  lastOfferBy: OfferBy;
  distanceKm?: number | null;
  workerDetails?: WorkerProfile | null;
  negotiationHistory: NegotiationEntry[];
  respondedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  ivrStatus: IvrStatus;
  ivrCallSid: string | null;
  rating: number | null;
  ratingComment: string;
  ratedAt: string | null;
  createdAt: string;
  updatedAt: string;
  // Present on /bookings/me (customer-facing list) or /bookings/worker (worker-facing list).
  worker?: BookingWorkerSummary;
  customer?: BookingCustomerSummary;
}

export interface CreateBookingInput {
  workerId: string;
  serviceCategory: string;
  area: string;
  notes?: string;
  offeredPrice?: number;
  scheduledDate?: string;
}

export interface BookingWorkerStatusInput {
  status: "accepted" | "rejected" | "completed";
}

export interface CounterOfferInput {
  price: number;
  note?: string;
}

export interface RespondToCounterInput {
  action: "accept" | "reject" | "counter";
  price?: number;
  note?: string;
}

// POST /api/bookings/:id/rating
export interface RateBookingInput {
  rating: number;
  comment?: string;
}

// backend/src/models/CallLog.js
export type CallDirection = "outbound" | "inbound";
export type CallPurpose = "job_offer" | "registration_assistance";
export type CallStatus = "queued" | "initiated" | "ringing" | "in-progress" | "completed" | "failed" | "busy" | "no-answer" | "unknown";

export interface CallLog {
  id: string;
  callSid: string | null;
  booking: string | null;
  worker: string | null;
  direction: CallDirection;
  purpose: CallPurpose;
  fromPhone: string;
  toPhone: string;
  digits: string;
  status: CallStatus;
  durationSeconds: number | null;
  recordingUrl: string | null;
  failureReason: string;
  createdAt: string;
  updatedAt: string;
}

// backend/src/models/Message.js
export interface Message {
  id: string;
  booking: string;
  by: OfferBy; // "customer" | "worker"
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface SendMessageInput {
  text: string;
}

// backend/src/models/Notification.js
export type NotificationType =
  | "booking_created"
  | "booking_accepted"
  | "booking_rejected"
  | "booking_countered"
  | "booking_completed"
  | "booking_cancelled"
  | "new_message";

export interface Notification {
  id: string;
  user: string;
  type: NotificationType;
  title: string;
  body: string;
  booking: string | null;
  read: boolean;
  createdAt: string;
  updatedAt: string;
}

// GET /api/notifications
export interface NotificationList {
  items: Notification[];
  total: number;
  page: number;
  limit: number;
  unread: number;
}

// PATCH /api/auth/me
export interface UpdateMeInput {
  name?: string;
  phone?: string;
  area?: string;
}

// PATCH /api/auth/me/password
export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

// PATCH /api/workers/me/profile
export interface UpdateWorkerProfileInput {
  fullName?: string;
  skills?: string[];
  experienceYears?: number;
  location?: { area: string; city: string; pincode: string };
  preferredLanguage?: Language;
  availability?: { days: WeekDay[]; shift: Shift };
}

// PATCH /api/workers/me/availability
export interface UpdateAvailabilityInput {
  isOnline: boolean;
}

// GET /api/workers/me/earnings
export interface RecentPayout {
  bookingId: string;
  serviceCategory: string;
  customerName: string;
  amount: number;
  completedAt: string | null;
}

export interface EarningsSummary {
  totalEarnings: number;
  completedJobsCount: number;
  thisMonthEarnings: number;
  recentPayouts: RecentPayout[];
}

// POST /api/auth/me/avatar
export interface AvatarUploadResult {
  picture: string;
}

// GET /api/admin/reports
export interface BookingTrendPoint {
  date: string;
  count: number;
}

export interface CallStats {
  total: number;
  completed: number;
  failed: number;
  successRate: number;
}

export interface TopWorkerStat {
  workerId: string;
  fullName: string;
  serviceCategory: string;
  totalBookings: number;
  completedCount: number;
}

export interface AdminReports {
  bookingsByStatus: Record<BookingStatus, number>;
  bookingsTrend: BookingTrendPoint[];
  callStats: CallStats;
  topWorkers: TopWorkerStat[];
}


