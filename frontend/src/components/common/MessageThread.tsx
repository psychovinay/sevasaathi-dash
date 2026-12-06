import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBookingMessages, useSendMessage } from "@/hooks/useMessages";

interface MessageThreadProps {
  bookingId: string;
  title: string;
  role: "customer" | "worker";
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Chat scoped to a single booking — shared by /customer/bookings and /worker/bookings.
export default function MessageThread({ bookingId, title, role, open, onOpenChange }: MessageThreadProps) {
  const { data, isPending } = useBookingMessages(bookingId, open);
  const send = useSendMessage(bookingId);
  const [text, setText] = useState("");

  const submit = () => {
    const value = text.trim();
    if (!value) return;
    send.mutate(value, { onSuccess: () => setText("") });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid={`message-thread-${bookingId}`}>
        <DialogHeader>
          <DialogTitle>Chat · {title}</DialogTitle>
          <DialogDescription>Messages about this booking only.</DialogDescription>
        </DialogHeader>
        <div className="max-h-80 min-h-[120px] space-y-2 overflow-y-auto rounded-lg bg-slate-50 p-3" data-testid={`message-thread-${bookingId}-list`}>
          {isPending && <p className="text-center text-sm text-slate-400">Loading…</p>}
          {data && data.length === 0 && <p className="text-center text-sm text-slate-400">No messages yet. Say hello!</p>}
          {data?.map((m) => (
            <div key={m.id} className={`flex ${m.by === role ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${m.by === role ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <p className={`mt-1 text-[10px] ${m.by === role ? "text-blue-100" : "text-slate-400"}`}>
                  {new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="Type a message…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
            data-testid={`message-thread-${bookingId}-input`}
          />
          <Button onClick={submit} disabled={send.isPending || !text.trim()} data-testid={`message-thread-${bookingId}-send`}>
            Send
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
