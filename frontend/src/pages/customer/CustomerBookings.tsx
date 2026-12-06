import { Link } from "react-router-dom";
import { ArrowLeft, CalendarX2, MapPin, Clock, IndianRupee, PhoneCall, MessageCircle } from "lucide-react";
import { useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge } from "@/components/common/StatusBadge";
import NegotiationPanel, { NegotiationHistory } from "@/components/common/NegotiationPanel";
import MessageThread from "@/components/common/MessageThread";
import WorkerAvatar from "@/components/common/WorkerAvatar";
import RateBookingDialog from "@/components/common/RateBookingDialog";
import { useMyBookings, useCancelBooking, useRespondToCounter } from "@/hooks/useBookings";
import { useCategoryName, formatDate } from "@/lib/labels";
import type { Booking } from "@/types/api";

const IVR_NOTE: Partial<Record<Booking["ivrStatus"], string>> = {
  queued: "Calling this worker now…",
  initiated: "Calling this worker now…",
  ringing: "Phone is ringing…",
  "in-progress": "On the call now…",
  failed: "The call to this worker failed — they may not have responded yet.",
  "no-answer": "The worker didn't pick up the call.",
  busy: "The worker's line was busy.",
  not_configured: "Phone calling for this worker isn't set up yet.",
};

function BookingCard({ booking }: { booking: Booking }) {
  const categoryName = useCategoryName();
  const cancel = useCancelBooking();
  const respond = useRespondToCounter();
  const [chatOpen, setChatOpen] = useState(false);
  const cancellable = booking.status === "pending" || booking.status === "negotiating" || booking.status === "accepted";
  const ivrNote = booking.worker?.channel === "basic_phone" ? IVR_NOTE[booking.ivrStatus] : undefined;

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-start" data-testid={`customer-booking-${booking.id}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold text-slate-900">{categoryName(booking.serviceCategory)}</h3>
          <BookingStatusBadge status={booking.status} testId={`customer-booking-${booking.id}-status`} />
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <WorkerAvatar picture={booking.worker?.picture} name={booking.worker?.fullName ?? "Worker"} size="sm" testId={`customer-booking-${booking.id}-worker-avatar`} />
          <div>
            <p className="text-sm font-medium text-slate-700">{booking.worker?.fullName ?? "Worker"} · {booking.worker ? booking.worker.phone : ""}</p>
            {booking.worker?.proxy && (
              <p className="text-xs text-purple-700 font-medium">
                Managed by Representative: <strong>{booking.worker.proxy.proxyName}</strong> ({booking.worker.proxy.relationship})
              </p>
            )}
          </div>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><MapPin className="h-4 w-4 text-slate-400" /> {booking.area}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><Clock className="h-4 w-4 text-slate-400" /> Requested {formatDate(booking.createdAt)}{booking.scheduledDate ? ` · for ${formatDate(booking.scheduledDate)}` : ""}</p>
        {booking.notes && <p className="mt-1.5 text-sm text-slate-500">"{booking.notes}"</p>}
        {ivrNote && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-indigo-600" data-testid={`customer-booking-${booking.id}-ivr-note`}>
            <PhoneCall className="h-3.5 w-3.5" /> {ivrNote}
          </p>
        )}
        <NegotiationHistory booking={booking} />
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
          data-testid={`customer-booking-${booking.id}-message`}
        >
          <MessageCircle className="h-3.5 w-3.5" /> Message
        </button>
      </div>
      <div className="flex flex-col items-start gap-3 sm:items-end">
        {booking.offeredPrice != null && (
          <p className="flex items-center gap-1 text-lg font-bold text-slate-900"><IndianRupee className="h-4 w-4" />{booking.offeredPrice}</p>
        )}
        <NegotiationPanel
          booking={booking}
          role="customer"
          busy={respond.isPending}
          onAccept={() => respond.mutate({ id: booking.id, action: "accept" })}
          onReject={() => respond.mutate({ id: booking.id, action: "reject" })}
          onCounter={(price, note) => respond.mutate({ id: booking.id, action: "counter", price, note })}
        />
        {cancellable && (
          <Button variant="outline" className="h-9 border-red-200 px-4 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => cancel.mutate(booking.id)} disabled={cancel.isPending} data-testid={`customer-booking-${booking.id}-cancel`}>
            Cancel
          </Button>
        )}
        {booking.status === "completed" && <RateBookingDialog booking={booking} />}
      </div>
      <MessageThread bookingId={booking.id} title={booking.worker?.fullName ?? "Worker"} role="customer" open={chatOpen} onOpenChange={setChatOpen} />
    </article>
  );
}

export default function CustomerBookings() {
  const { data, isPending, isError } = useMyBookings();

  return (
    <DashboardLayout role="customer" topbarRight={<UserChip showBell />}>
      <div className="space-y-6 animate-fade-up" data-testid="customer-bookings-page">
        <div>
          <Link to="/customer" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700" data-testid="customer-bookings-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-[26px]">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">Every booking request you've sent, its price negotiation, and its status.</p>
        </div>

        {isPending && <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading your bookings…</p>}
        {isError && <p className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-600" data-testid="customer-bookings-error">Couldn't load your bookings. Refresh to try again.</p>}
        {data && data.length === 0 && (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center" data-testid="customer-bookings-empty">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><CalendarX2 className="h-6 w-6" /></span>
            <p className="mt-3 font-semibold text-slate-800">No bookings yet</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">Find a worker and send a booking request to see it here.</p>
          </div>
        )}
        <div className="space-y-3" data-testid="customer-bookings-list">
          {data?.map((b) => <BookingCard key={b.id} booking={b} />)}
        </div>
      </div>
    </DashboardLayout>
  );
}
