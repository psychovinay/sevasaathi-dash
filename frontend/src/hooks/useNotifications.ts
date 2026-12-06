import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationService } from "@/services/notificationService";

export const NOTIFICATIONS_KEY = ["notifications"] as const;

// Polled every 15s while any page using it is mounted — enough for a "new message" badge to
// feel live without a websocket.
export const useNotifications = (enabled = true) =>
  useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: () => notificationService.list(1, 20),
    enabled,
    refetchInterval: enabled ? 15000 : false,
  });

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}
