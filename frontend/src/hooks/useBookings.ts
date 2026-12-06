import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { bookingService } from "@/services/bookingService";
import { workerService } from "@/services/authService";
import { errorMessage } from "@/lib/errors";
import type { CreateBookingInput, RateBookingInput } from "@/types/api";

export const useWorkerSearch = (params: {
  serviceCategory?: string;
  area?: string;
  lat?: number;
  lng?: number;
  radius?: number;
  expandRadius?: boolean;
}) =>
  useQuery({
    queryKey: ["workers", "search", params],
    queryFn: () => workerService.search(params),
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

export function useCounterAsWorker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, price, note }: { id: string; price: number; note?: string }) => bookingService.counterAsWorker(id, { price, note }),
    onSuccess: () => {
      toast.success("Counter-offer sent to the customer");
      qc.invalidateQueries({ queryKey: ["bookings", "worker"] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useRespondToCounter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, price, note }: { id: string; action: "accept" | "reject" | "counter"; price?: number; note?: string }) =>
      bookingService.respondToCounter(id, { action, price, note }),
    onSuccess: (b) => {
      const msg = b.status === "accepted" ? "Booking confirmed!" : b.status === "rejected" ? "Booking declined" : "Counter-offer sent to the worker";
      toast.success(msg);
      qc.invalidateQueries({ queryKey: ["bookings", "me"] });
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

export function useRateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: RateBookingInput }) => bookingService.rate(id, body),
    onSuccess: () => {
      toast.success("Thanks for the feedback!");
      qc.invalidateQueries({ queryKey: ["bookings", "me"] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}
