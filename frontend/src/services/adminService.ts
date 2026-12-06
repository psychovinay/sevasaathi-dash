import { apiGet, apiPatch, apiPost } from "@/lib/api";
import type {
  AdminCreateWorkerInput, AdminOverview, AdminReports, ApiSuccess, AuthUser, Booking, CallLog, Paginated, WorkerProfile, ActivationStatus, VerificationStatus,
} from "@/types/api";

const unwrap = <T>(r: ApiSuccess<T>) => r.data;

const qs = (params: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "" && v !== "all") s.set(k, String(v));
  });
  const str = s.toString();
  return str ? `?${str}` : "";
};

export interface WorkerFilters {
  search?: string;
  channel?: string;
  verification?: string;
  activation?: string;
  page?: number;
}

export interface CustomerFilters {
  search?: string;
  status?: string;
  page?: number;
}

export interface CallFilters {
  page?: number;
}

export interface AdminBookingFilters {
  status?: string;
  page?: number;
}

export const adminService = {
  overview: () => apiGet<ApiSuccess<AdminOverview>>("/admin/overview").then(unwrap),
  listWorkers: (f: WorkerFilters) => apiGet<ApiSuccess<Paginated<WorkerProfile>>>(`/admin/workers${qs({ ...f })}`).then(unwrap),
  getWorker: (id: string) => apiGet<ApiSuccess<{ worker: WorkerProfile; account: AuthUser | null }>>(`/admin/workers/${id}`).then(unwrap),
  createWorker: (body: AdminCreateWorkerInput) => apiPost<ApiSuccess<WorkerProfile>>("/admin/workers", body).then(unwrap),
  updateWorkerStatus: (id: string, body: { verificationStatus?: VerificationStatus; activationStatus?: ActivationStatus }) =>
    apiPatch<ApiSuccess<WorkerProfile>>(`/admin/workers/${id}/status`, body).then(unwrap),
  listCustomers: (f: CustomerFilters) => apiGet<ApiSuccess<Paginated<AuthUser>>>(`/admin/customers${qs({ ...f })}`).then(unwrap),
  updateCustomerStatus: (id: string, isActive: boolean) => apiPatch<ApiSuccess<AuthUser>>(`/admin/customers/${id}/status`, { isActive }).then(unwrap),
  listCalls: (f: CallFilters) => apiGet<ApiSuccess<Paginated<CallLog>>>(`/admin/calls${qs({ ...f })}`).then(unwrap),
  listBookings: (f: AdminBookingFilters) => apiGet<ApiSuccess<Paginated<Booking>>>(`/admin/bookings${qs({ ...f })}`).then(unwrap),
  reports: () => apiGet<ApiSuccess<AdminReports>>("/admin/reports").then(unwrap),
};
