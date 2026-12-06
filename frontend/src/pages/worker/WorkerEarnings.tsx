import { Link } from "react-router-dom";
import { ArrowLeft, IndianRupee, CheckCircle2, CalendarClock, Wallet } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import StatCard from "@/components/common/StatCard";
import { useWorkerEarnings } from "@/hooks/useWorkerExtras";
import { useCategoryName, formatDate } from "@/lib/labels";

const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default function WorkerEarnings() {
  const { data, isPending, isError } = useWorkerEarnings();
  const categoryName = useCategoryName();

  return (
    <DashboardLayout role="worker" topbarRight={<UserChip showBell />}>
      <div className="space-y-6 animate-fade-up" data-testid="worker-earnings-page">
        <div>
          <Link to="/worker" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700" data-testid="worker-earnings-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-[26px]">Earnings</h1>
          <p className="mt-1 text-sm text-slate-600">Totals computed from your completed bookings. No payment processor is connected yet — these figures aren't a real payout.</p>
        </div>

        {isPending && <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading earnings…</p>}
        {isError && <p className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-600" data-testid="worker-earnings-error">Couldn't load earnings. Refresh to try again.</p>}

        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Total Earnings" value={money(data.totalEarnings)} icon={Wallet} tone="blue" testId="worker-earnings-total" />
              <StatCard label="This Month" value={money(data.thisMonthEarnings)} icon={IndianRupee} tone="green" testId="worker-earnings-month" />
              <StatCard label="Completed Jobs" value={String(data.completedJobsCount)} icon={CheckCircle2} tone="indigo" testId="worker-earnings-jobs" />
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-card)]">
              <div className="border-b border-slate-100 px-5 py-3.5">
                <p className="text-sm font-semibold text-slate-900">Recent Completed Jobs</p>
              </div>
              {data.recentPayouts.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-14 text-center" data-testid="worker-earnings-empty">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><CalendarClock className="h-6 w-6" /></span>
                  <p className="mt-3 font-semibold text-slate-800">No completed jobs yet</p>
                  <p className="mt-1 max-w-sm text-sm text-slate-500">Earnings appear here once you mark an accepted booking complete.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100" data-testid="worker-earnings-list">
                  {data.recentPayouts.map((p) => (
                    <div key={p.bookingId} className="flex items-center justify-between gap-3 px-5 py-4" data-testid={`worker-earnings-payout-${p.bookingId}`}>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{categoryName(p.serviceCategory)} · {p.customerName}</p>
                        <p className="text-xs text-slate-500">{p.completedAt ? formatDate(p.completedAt) : "—"}</p>
                      </div>
                      <p className="shrink-0 font-bold text-slate-900">{money(p.amount)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
