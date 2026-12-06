import { apiGet, apiPatch } from "@/lib/api";
import type { ApiSuccess, Notification, NotificationList } from "@/types/api";

const unwrap = <T>(r: ApiSuccess<T>) => r.data;

export const notificationService = {
  list: (page = 1, limit = 20) => apiGet<ApiSuccess<NotificationList>>(`/notifications?page=${page}&limit=${limit}`).then(unwrap),
  markRead: (id: string) => apiPatch<ApiSuccess<Notification>>(`/notifications/${id}/read`).then(unwrap),
  markAllRead: () => apiPatch<ApiSuccess<{ ok: boolean }>>("/notifications/read-all").then(unwrap),
};
