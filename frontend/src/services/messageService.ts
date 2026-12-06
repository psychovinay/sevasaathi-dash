import { apiGet, apiPost } from "@/lib/api";
import type { ApiSuccess, Message, SendMessageInput } from "@/types/api";

const unwrap = <T>(r: ApiSuccess<T>) => r.data;

export const messageService = {
  list: (bookingId: string) => apiGet<ApiSuccess<Message[]>>(`/bookings/${bookingId}/messages`).then(unwrap),
  send: (bookingId: string, body: SendMessageInput) => apiPost<ApiSuccess<Message>>(`/bookings/${bookingId}/messages`, body).then(unwrap),
};
