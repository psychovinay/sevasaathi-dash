import { useState } from "react";
import { IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/labels";
import type { Booking, OfferBy } from "@/types/api";

const MAX_ROUNDS = 3;

// Shown under a booking card whenever it's still being negotiated. `role` is the viewer's own
// role — the panel decides whose turn it is from booking.lastOfferBy and only shows action
// buttons when it's genuinely this viewer's turn to respond.
interface NegotiationPanelProps {
  booking: Booking;
  role: "customer" | "worker";
  onAccept: () => void;
  onReject: () => void;
  onCounter: (price: number, note?: string) => void;
  busy?: boolean;
}

export default function NegotiationPanel({ booking, role, onAccept, onReject, onCounter, busy }: NegotiationPanelProps) {
  const [showCounter, setShowCounter] = useState(false);
  const [price, setPrice] = useState(booking.offeredPrice != null ? String(booking.offeredPrice) : "");
  const [note, setNote] = useState("");

  const open = booking.status === "pending" || booking.status === "negotiating";
  const otherPartyOffered: OfferBy = role === "worker" ? "customer" : "worker";
  const isMyTurn = open && booking.lastOfferBy === otherPartyOffered;
  const canCounter = booking.round < MAX_ROUNDS;

  if (!open) return null;

  if (!isMyTurn) {
    return (
      <p className="text-xs font-medium text-slate-500" data-testid={`negotiation-waiting-${booking.id}`}>
        Waiting for {role === "worker" ? "the customer's" : "the worker's"} response…
      </p>
    );
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end" data-testid={`negotiation-panel-${booking.id}`}>
      {!showCounter ? (
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="h-9 border-red-200 px-4 text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={onReject}
            disabled={busy}
            data-testid={`negotiation-${booking.id}-reject`}
          >
            Decline
          </Button>
          {canCounter && (
            <Button variant="outline" className="h-9 px-4" onClick={() => setShowCounter(true)} disabled={busy} data-testid={`negotiation-${booking.id}-open-counter`}>
              Counter
            </Button>
          )}
          <Button className="h-9 px-5" onClick={onAccept} disabled={busy} data-testid={`negotiation-${booking.id}-accept`}>
            Accept
          </Button>
        </div>
      ) : (
        <div className="w-full max-w-[230px] space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <Input type="number" min={0} placeholder="Your price (₹)" value={price} onChange={(e) => setPrice(e.target.value)} data-testid={`negotiation-${booking.id}-counter-price`} />
          <Input placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} data-testid={`negotiation-${booking.id}-counter-note`} />
          <div className="flex gap-2">
            <Button variant="outline" className="h-8 flex-1 px-3 text-xs" onClick={() => setShowCounter(false)} data-testid={`negotiation-${booking.id}-cancel-counter`}>
              Cancel
            </Button>
            <Button
              className="h-8 flex-1 px-3 text-xs"
              disabled={busy || !price || Number(price) < 0}
              onClick={() => {
                onCounter(Number(price), note.trim() || undefined);
                setShowCounter(false);
                setNote("");
              }}
              data-testid={`negotiation-${booking.id}-submit-counter`}
            >
              Send
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

const OFFER_LABEL: Record<OfferBy, string> = { customer: "Customer", worker: "Worker" };

// Collapsible-free simple trail of every offer made so far, oldest first.
export function NegotiationHistory({ booking }: { booking: Booking }) {
  if ((booking.negotiationHistory?.length ?? 0) < 2) return null;
  return (
    <div className="mt-2 space-y-1 rounded-lg bg-slate-50 p-2.5" data-testid={`negotiation-history-${booking.id}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Round {booking.round} of {MAX_ROUNDS} · Negotiation history</p>
      {booking.negotiationHistory.map((entry, i) => (
        <p key={i} className="flex items-center gap-1 text-xs text-slate-600">
          <span className="font-medium text-slate-700">{OFFER_LABEL[entry.by]}</span>
          offered
          <span className="inline-flex items-center font-semibold text-slate-900"><IndianRupee className="h-3 w-3" />{entry.price}</span>
          {entry.note && <span className="italic text-slate-400">"{entry.note}"</span>}
          <span className="ml-auto text-slate-400">{formatDate(entry.at)}</span>
        </p>
      ))}
    </div>
  );
}
