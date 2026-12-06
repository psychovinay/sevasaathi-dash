import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { bookingService } from "@/services/bookingService";
import { workerService } from "@/services/authService";
import { errorMessage } from "@/lib/errors";
import type { CreateBookingInput } from "@/types/api";

export const useWorkerSearch = (params: { serviceCategory?: string; area?: string }) =>
  useQuery({
    queryKey: ["workers", "search", params],
    queryFn: () => workerService.search(params),
    enabled: Boolean(params.serviceCategory),
  });

export const useMyBookings = () => useQuery({ queryKey: ["bookings", "me"], queryFn: bookingService.listMine });

export const useWorkerBookings = () => useQuery({ queryKey: ["bookings", "worker"], queryFn: bookingService.listForWorker });

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateBookingInput) => bookingService.create(body),
    onSuccess: () => {
      toast.success("Booking request sent", { description: "The worker will respond to your request shortly." });
      qc.invalidateQueries({ queryKey: ["bookings", "me"] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useRespondBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: "accepted" | "rejected" | "completed" }) => bookingService.updateStatus(id, { status }),
    onSuccess: (b) => {
      const label = b.status === "accepted" ? "accepted" : b.status === "rejected" ? "declined" : "marked complete";
      toast.success(`Booking ${label}`);
      qc.invalidateQueries({ queryKey: ["bookings", "worker"] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bookingService.cancel(id),
    onSuccess: () => {
      toast.success("Booking cancelled");
      qc.invalidateQueries({ queryKey: ["bookings", "me"] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}
