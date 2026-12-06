import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { workerService } from "@/services/authService";
import { errorMessage } from "@/lib/errors";
import { ME_KEY } from "@/hooks/useAuth";
import type { MePayload, UpdateAvailabilityInput } from "@/types/api";

export const useWorkerEarnings = () => useQuery({ queryKey: ["workers", "me", "earnings"], queryFn: workerService.earnings });

// The quick on/off toggle on the dashboard + /worker/availability — persists to the server so it
// survives a refresh (previously a local-only useState that never saved).
export function useUpdateAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateAvailabilityInput) => workerService.updateAvailability(body),
    onSuccess: (profile) => {
      qc.setQueryData<MePayload | null>(ME_KEY, (prev) => (prev ? { ...prev, workerProfile: profile } : prev));
      toast.success(profile.isOnline ? "You're online" : "You're offline", { description: profile.isOnline ? "Customers can book you now." : "You won't receive new job requests." });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}
