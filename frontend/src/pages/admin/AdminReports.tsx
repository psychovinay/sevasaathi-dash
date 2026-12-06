import { PhoneCall, CheckCircle2, TrendingUp } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell } from "recharts";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import { useAdminReports } from "@/hooks/useAdmin";
import { useCategoryName } from "@/lib/labels";
import type { BookingStatus } from "@/types/api";

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "Pending",
  negotiating: "Negotiating",
  accepted: "Accepted",
  rejected: "Declined",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_COLORS: Record<BookingStatus, string> = {
  pending: "#f59e0b",
  negotiating: "#8b5cf6",
  accepted: "#3b82f6",
  rejected: "#ef4444",
  completed: "#10b981",
  cancelled: "#94a3b8",
};

export default function AdminReports() {
  const { data, isPending, isError } = useAdminReports();
  const categoryName = useCategoryName();

  return (
    <DashboardLayout role="admin" topbarRight={<UserChip />}>
      <div className="space-y-6 animate-fade-up" data-testid="admin-reports">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-[26px]">Reports</h1>
          <p className="mt-1 text-sm text-slate-600">Platform activity trends, IVR call success and worker performance.</p>
        </div>

        {isPending && <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading reports…</p>}
        {isError && (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-600" data-testid="admin-reports-error">
            Couldn't load reports. Refresh to try again.
          </p>
        )}

        {data && (
          <>
            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)]" data-testid="report-stat-total-bookings">
                <div className="flex items-center gap-2 text-slate-500">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-xs font-medium uppercase tracking-wide">Total Bookings</span>
                </div>
                <p className="mt-2 text-3xl font-bold text-slate-900">{Object.values(data.bookingsByStatus).reduce((a, b) => a + b, 0)}</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)]" data-testid="report-stat-call-success">
                <div className="flex items-center gap-2 text-slate-500">
                  <PhoneCall className="h-4 w-4" />
                  <span className="text-xs font-medium uppercase tracking-wide">IVR Call Success Rate</span>
                </div>
                <p className="mt-2 text-3xl font-bold text-slate-900">{data.callStats.successRate}%</p>
                <p className="mt-1 text-xs text-slate-500">
                  {data.callStats.completed} of {data.callStats.total} calls completed
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)]" data-testid="report-stat-completed">
                <div className="flex items-center gap-2 text-slate-500">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-xs font-medium uppercase tracking-wide">Completed Jobs</span>
                </div>
                <p className="mt-2 text-3xl font-bold text-slate-900">{data.bookingsByStatus.completed ?? 0}</p>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)]" data-testid="report-trend-chart">
              <h2 className="font-bold text-slate-900">Bookings — last 14 days</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.bookingsTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d: string) => d.slice(5)} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)]" data-testid="report-status-chart">
                <h2 className="font-bold text-slate-900">Bookings by status</h2>
                <div className="mt-4 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={(Object.keys(data.bookingsByStatus) as BookingStatus[]).map((status) => ({ status, label: STATUS_LABELS[status], count: data.bookingsByStatus[status] }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {(Object.keys(data.bookingsByStatus) as BookingStatus[]).map((status) => (
                          <Cell key={status} fill={STATUS_COLORS[status]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)]" data-testid="report-top-workers">
                <h2 className="font-bold text-slate-900">Top performing workers</h2>
                {data.topWorkers.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">No completed bookings yet.</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {data.topWorkers.map((w, i) => (
                      <li key={w.workerId} className="flex items-center justify-between gap-3 text-sm" data-testid={`top-worker-${w.workerId}`}>
                        <span className="flex items-center gap-2">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">{i + 1}</span>
                          <span className="font-medium text-slate-800">{w.fullName}</span>
                          <span className="text-xs text-slate-400">{categoryName(w.serviceCategory)}</span>
                        </span>
                        <span className="font-semibold text-slate-900">{w.completedCount} completed</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
