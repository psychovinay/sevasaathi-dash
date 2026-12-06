import { apiGet, apiPost } from "@/lib/api";
import type { ApiSuccess, LoginInput, MePayload, RegisterCustomerInput, RegisterWorkerInput, WorkerProfile, WorkerProfileInput } from "@/types/api";

const unwrap = <T>(r: ApiSuccess<T>) => r.data;

export const authService = {
  me: () => apiGet<ApiSuccess<MePayload | null>>("/auth/me").then(unwrap),
  login: (body: LoginInput) => apiPost<ApiSuccess<MePayload>>("/auth/login", body).then(unwrap),
  adminLogin: (body: LoginInput) => apiPost<ApiSuccess<MePayload>>("/auth/admin/login", body).then(unwrap),
  registerCustomer: (body: RegisterCustomerInput) => apiPost<ApiSuccess<MePayload>>("/auth/register/customer", body).then(unwrap),
  registerWorker: (body: RegisterWorkerInput) => apiPost<ApiSuccess<MePayload>>("/auth/register/worker", body).then(unwrap),
  google: (session_id: string, role: "customer" | "worker") => apiPost<ApiSuccess<MePayload>>("/auth/google", { session_id, role }).then(unwrap),
};

export const workerService = {
  completeProfile: (body: WorkerProfileInput) => apiPost<ApiSuccess<WorkerProfile>>("/workers/me/profile", body).then(unwrap),
  search: (params: { serviceCategory?: string; area?: string }) => {
    const qs = new URLSearchParams();
    if (params.serviceCategory) qs.set("serviceCategory", params.serviceCategory);
    if (params.area) qs.set("area", params.area);
    const q = qs.toString();
    return apiGet<ApiSuccess<WorkerProfile[]>>(`/workers/search${q ? `?${q}` : ""}`).then(unwrap);
  },
};
