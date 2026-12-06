import { apiGet, apiPatch, apiPost } from "@/lib/api";
import type { ApiSuccess, Booking, BookingWorkerStatusInput, CounterOfferInput, CreateBookingInput, RateBookingInput, RespondToCounterInput } from "@/types/api";

const unwrap = <T>(r: ApiSuccess<T>) => r.data;

export const bookingService = {
  create: (body: CreateBookingInput) => apiPost<ApiSuccess<Booking>>("/bookings", body).then(unwrap),
  listMine: () => apiGet<ApiSuccess<Booking[]>>("/bookings/me").then(unwrap),
  listForWorker: () => apiGet<ApiSuccess<Booking[]>>("/bookings/worker").then(unwrap),
  updateStatus: (id: string, body: BookingWorkerStatusInput) => apiPatch<ApiSuccess<Booking>>(`/bookings/${id}/status`, body).then(unwrap),
  cancel: (id: string) => apiPatch<ApiSuccess<Booking>>(`/bookings/${id}/cancel`).then(unwrap),
  counterAsWorker: (id: string, body: CounterOfferInput) => apiPost<ApiSuccess<Booking>>(`/bookings/${id}/counter`, body).then(unwrap),
  respondToCounter: (id: string, body: RespondToCounterInput) => apiPost<ApiSuccess<Booking>>(`/bookings/${id}/respond`, body).then(unwrap),
  rate: (id: string, body: RateBookingInput) => apiPost<ApiSuccess<Booking>>(`/bookings/${id}/rating`, body).then(unwrap),
};
