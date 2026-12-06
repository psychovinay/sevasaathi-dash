import { Link } from "react-router-dom";
import { ArrowLeft, CalendarX2, MapPin, Clock, IndianRupee, PhoneCall, MessageCircle } from "lucide-react";
import { useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge } from "@/components/common/StatusBadge";
import NegotiationPanel, { NegotiationHistory } from "@/components/common/NegotiationPanel";
import MessageThread from "@/components/common/MessageThread";
import { useWorkerBookings, useRespondBooking, useCounterAsWorker } from "@/hooks/useBookings";
import { useCategoryName, formatDate, formatPhone } from "@/lib/labels";
import type { Booking } from "@/types/api";

function WorkerBookingCard({ booking }: { booking: Booking }) {
  const categoryName = useCategoryName();
  const respond = useRespondBooking();
  const counter = useCounterAsWorker();
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-start" data-testid={`worker-booking-${booking.id}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold text-slate-900">{categoryName(booking.serviceCategory)}</h3>
          <BookingStatusBadge status={booking.status} testId={`worker-booking-${booking.id}-status`} />
        </div>
        <p className="mt-1.5 text-sm font-medium text-slate-700">{booking.customer?.name ?? "Customer"}{booking.customer?.phone ? ` · ${formatPhone(booking.customer.phone)}` : ""}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><MapPin className="h-4 w-4 text-slate-400" /> {booking.area}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><Clock className="h-4 w-4 text-slate-400" /> Requested {formatDate(booking.createdAt)}{booking.scheduledDate ? ` · for ${formatDate(booking.scheduledDate)}` : ""}</p>
        {booking.notes && <p className="mt-1.5 text-sm text-slate-500">"{booking.notes}"</p>}
        <NegotiationHistory booking={booking} />
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
          data-testid={`worker-booking-${booking.id}-message`}
        >
          <MessageCircle className="h-3.5 w-3.5" /> Message
        </button>
      </div>
      <div className="flex flex-col items-start gap-3 sm:items-end">
        {booking.offeredPrice != null && (
          <p className="flex items-center gap-1 text-lg font-bold text-slate-900"><IndianRupee className="h-4 w-4" />{booking.offeredPrice} <span className="text-xs font-normal text-slate-500">on the table</span></p>
        )}
        {booking.customer?.phone && (
          <a href={`tel:${booking.customer.phone}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700" data-testid={`worker-booking-${booking.id}-call`}>
            <PhoneCall className="h-3.5 w-3.5" /> Call customer
          </a>
        )}
        <NegotiationPanel
          booking={booking}
          role="worker"
          busy={respond.isPending || counter.isPending}
          onAccept={() => respond.mutate({ id: booking.id, status: "accepted" })}
          onReject={() => respond.mutate({ id: booking.id, status: "rejected" })}
          onCounter={(price, note) => counter.mutate({ id: booking.id, price, note })}
        />
        {booking.status === "accepted" && (
          <Button className="h-9 px-5" onClick={() => respond.mutate({ id: booking.id, status: "completed" })} disabled={respond.isPending} data-testid={`worker-booking-${booking.id}-complete`}>
            Mark Complete
          </Button>
        )}
      </div>
      <MessageThread bookingId={booking.id} title={booking.customer?.name ?? "Customer"} role="worker" open={chatOpen} onOpenChange={setChatOpen} />
    </article>
  );
}

export default function WorkerBookings() {
  const { data, isPending, isError } = useWorkerBookings();

  return (
    <DashboardLayout role="worker" topbarRight={<UserChip showBell />}>
      <div className="space-y-6 animate-fade-up" data-testid="worker-bookings-page">
        <div>
          <Link to="/worker" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700" data-testid="worker-bookings-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-[26px]">Job Requests & Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">Every booking request from customers, its price negotiation, and its status.</p>
        </div>

        {isPending && <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading your bookings…</p>}
        {isError && <p className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-600" data-testid="worker-bookings-error">Couldn't load your bookings. Refresh to try again.</p>}
        {data && data.length === 0 && (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center" data-testid="worker-bookings-empty">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><CalendarX2 className="h-6 w-6" /></span>
            <p className="mt-3 font-semibold text-slate-800">No job requests yet</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">Booking requests from customers will show up here.</p>
          </div>
        )}
        <div className="space-y-3" data-testid="worker-bookings-list">
          {data?.map((b) => <WorkerBookingCard key={b.id} booking={b} />)}
        </div>
      </div>
    </DashboardLayout>
  );
}
