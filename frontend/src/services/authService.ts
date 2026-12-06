import { apiGet, apiPatch, apiPost, apiUpload } from "@/lib/api";
import type {
  ApiSuccess,
  AvatarUploadResult,
  ChangePasswordInput,
  EarningsSummary,
  LoginInput,
  MePayload,
  RegisterCustomerInput,
  RegisterWorkerInput,
  UpdateAvailabilityInput,
  UpdateMeInput,
  UpdateWorkerProfileInput,
  WorkerProfile,
  WorkerProfileInput,
} from "@/types/api";

const unwrap = <T>(r: ApiSuccess<T>) => r.data;

export const authService = {
  me: () => apiGet<ApiSuccess<MePayload | null>>("/auth/me").then(unwrap),
  login: (body: LoginInput) => apiPost<ApiSuccess<MePayload>>("/auth/login", body).then(unwrap),
  adminLogin: (body: LoginInput) => apiPost<ApiSuccess<MePayload>>("/auth/admin/login", body).then(unwrap),
  registerCustomer: (body: RegisterCustomerInput) => apiPost<ApiSuccess<MePayload>>("/auth/register/customer", body).then(unwrap),
  registerWorker: (body: RegisterWorkerInput) => apiPost<ApiSuccess<MePayload>>("/auth/register/worker", body).then(unwrap),
  google: (session_id: string, role: "customer" | "worker") => apiPost<ApiSuccess<MePayload>>("/auth/google", { session_id, role }).then(unwrap),
  updateMe: (body: UpdateMeInput) => apiPatch<ApiSuccess<MePayload>>("/auth/me", body).then(unwrap),
  changePassword: (body: ChangePasswordInput) => apiPatch<ApiSuccess<{ ok: boolean }>>("/auth/me/password", body).then(unwrap),
  uploadAvatar: (file: File) => apiUpload<ApiSuccess<AvatarUploadResult>>("/auth/me/avatar", "avatar", file).then(unwrap),
};

export const workerService = {
  completeProfile: (body: WorkerProfileInput) => apiPost<ApiSuccess<WorkerProfile>>("/workers/me/profile", body).then(unwrap),
  updateProfile: (body: UpdateWorkerProfileInput) => apiPatch<ApiSuccess<WorkerProfile>>("/workers/me/profile", body).then(unwrap),
  updateAvailability: (body: UpdateAvailabilityInput) => apiPatch<ApiSuccess<WorkerProfile>>("/workers/me/availability", body).then(unwrap),
  earnings: () => apiGet<ApiSuccess<EarningsSummary>>("/workers/me/earnings").then(unwrap),
  search: (params: {
    serviceCategory?: string;
    area?: string;
    lat?: number;
    lng?: number;
    radius?: number;
    expandRadius?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params.serviceCategory) qs.set("serviceCategory", params.serviceCategory);
    if (params.area) qs.set("area", params.area);
    if (params.lat !== undefined) qs.set("lat", String(params.lat));
    if (params.lng !== undefined) qs.set("lng", String(params.lng));
    if (params.radius !== undefined) qs.set("radius", String(params.radius));
    if (params.expandRadius) qs.set("expandRadius", "true");
    const q = qs.toString();
    return apiGet<ApiSuccess<WorkerProfile[]>>(`/workers/search${q ? `?${q}` : ""}`).then(unwrap);
  },
};
