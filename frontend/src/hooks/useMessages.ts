import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { messageService } from "@/services/messageService";
import { errorMessage } from "@/lib/errors";

export const useBookingMessages = (bookingId: string, enabled: boolean) =>
  useQuery({
    queryKey: ["messages", bookingId],
    queryFn: () => messageService.list(bookingId),
    enabled,
    refetchInterval: enabled ? 5000 : false,
  });

export function useSendMessage(bookingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => messageService.send(bookingId, { text }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["messages", bookingId] }),
    onError: (err) => toast.error(errorMessage(err)),
  });
}
