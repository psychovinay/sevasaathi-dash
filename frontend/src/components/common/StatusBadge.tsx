import { cn } from "@/lib/utils";
import type { ActivationStatus, BookingStatus, VerificationStatus } from "@/types/api";
import { ACTIVATION_LABELS, VERIFICATION_LABELS } from "@/lib/labels";

const VERIFY_TONE: Record<VerificationStatus, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  verified: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
};

const ACTIVE_TONE: Record<ActivationStatus, string> = {
  active: "bg-blue-50 text-blue-700 ring-blue-200",
  inactive: "bg-slate-100 text-slate-600 ring-slate-200",
};

const base = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset";

export function VerificationBadge({ status, testId }: { status: VerificationStatus; testId?: string }) {
  return <span className={cn(base, VERIFY_TONE[status])} data-testid={testId}>{VERIFICATION_LABELS[status]}</span>;
}

export function ActivationBadge({ status, testId }: { status: ActivationStatus; testId?: string }) {
  return (
    <span className={cn(base, ACTIVE_TONE[status])} data-testid={testId}>
      <span className={cn("h-1.5 w-1.5 rounded-full", status === "active" ? "bg-blue-500" : "bg-slate-400")} />
      {ACTIVATION_LABELS[status]}
    </span>
  );
}

export function AccountBadge({ active, testId }: { active: boolean; testId?: string }) {
  return <ActivationBadge status={active ? "active" : "inactive"} testId={testId} />;
}

const BOOKING_LABELS: Record<BookingStatus, string> = {
  pending: "Pending",
  negotiating: "Negotiating",
  accepted: "Accepted",
  rejected: "Declined",
  completed: "Completed",
  cancelled: "Cancelled",
};

const BOOKING_TONE: Record<BookingStatus, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  negotiating: "bg-violet-50 text-violet-700 ring-violet-200",
  accepted: "bg-blue-50 text-blue-700 ring-blue-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
};

export function BookingStatusBadge({ status, testId }: { status: BookingStatus; testId?: string }) {
  return <span className={cn(base, BOOKING_TONE[status])} data-testid={testId}>{BOOKING_LABELS[status]}</span>;
}
