import { Link } from "react-router-dom";
import { Users, ShieldAlert, UserCheck, PhoneCall, UserPlus, ArrowRight, Smartphone, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import StatCard from "@/components/common/StatCard";
import SectionHeader from "@/components/common/SectionHeader";
import { ActivationBadge, VerificationBadge } from "@/components/common/StatusBadge";
import { useAdminOverview } from "@/hooks/useAdmin";
import { useMe } from "@/hooks/useAuth";
import { formatDate, useCategoryName } from "@/lib/labels";

export default function AdminOverview() {
  const { data, isPending, isError } = useAdminOverview();
  const { data: me } = useMe();
  const categoryName = useCategoryName();
  const n = (v: number | undefined) => (isPending ? "…" : isError ? "—" : String(v ?? 0));

  return (
    <DashboardLayout role="admin" topbarRight={<UserChip />}>
      <div className="space-y-8 animate-fade-up" data-testid="admin-overview">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-[28px]" data-testid="admin-overview-title">Welcome, {me?.user.name.split(" ")[0]}</h1>
            <p className="mt-1 text-slate-600">Here's what's happening across SevaSaathi today.</p>
          </div>
          <Link to="/admin/workers/new" className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700" data-testid="admin-overview-add-worker-button">
            <UserPlus className="h-4 w-4" /> Add Worker
          </Link>
        </div>

        {isError && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" data-testid="admin-overview-error">Couldn't load overview numbers. Refresh to try again.</p>}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="admin-overview-stats">
          <StatCard label="Total Workers" value={n(data?.workers.total)} icon={Users} tone="blue" testId="admin-stat-total-workers" />
          <StatCard label="Pending Verification" value={n(data?.workers.pendingVerification)} icon={ShieldAlert} tone="amber" testId="admin-stat-pending" />
          <StatCard label="Active Workers" value={n(data?.workers.active)} icon={UserCheck} tone="green" testId="admin-stat-active" />
          <StatCard label="Customers" value={n(data?.customers.total)} icon={UsersRound} tone="indigo" testId="admin-stat-customers" />
        </section>

        {/* Quick Links for Admin */}
        <div className="flex items-center justify-between gap-3 bg-purple-50/70 p-4 rounded-xl border border-purple-200">
          <div>
            <h3 className="font-bold text-sm text-purple-900">Proxy Authorization Queue</h3>
            <p className="text-xs text-purple-700">Review pending worker representation requests and verify recorded worker consent.</p>
          </div>
          <Link to="/admin/proxies">
            <Button size="sm" className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1" data-testid="admin-open-proxies-queue">
              Open Proxy Queue →
            </Button>
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)]" data-testid="admin-recent-workers">
            <SectionHeader title="Recently added workers" action={<Link to="/admin/workers" className="text-sm font-semibold text-blue-600 hover:text-blue-700" data-testid="admin-recent-view-all">View all</Link>} />
            {data && data.recentWorkers.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-500" data-testid="admin-recent-empty">
                No workers yet. <Link to="/admin/workers/new" className="font-semibold text-blue-600">Add the first worker</Link>
              </div>
            )}
            <ul className="divide-y divide-slate-100">
              {data?.recentWorkers.map((w) => (
                <li key={w.id} className="flex flex-wrap items-center gap-3 py-3" data-testid={`admin-recent-worker-${w.id}`}>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                    {w.channel === "basic_phone" ? <PhoneCall className="h-[18px] w-[18px]" /> : <Smartphone className="h-[18px] w-[18px]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">{w.fullName}</p>
                    <p className="truncate text-xs text-slate-500">{categoryName(w.serviceCategory)} · {w.location.area} · {formatDate(w.createdAt)}</p>
                  </div>
                  <div className="flex gap-1.5"><VerificationBadge status={w.verificationStatus} /><ActivationBadge status={w.activationStatus} /></div>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)]" data-testid="admin-channel-split">
              <p className="text-sm font-bold text-slate-900">Workers by channel</p>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-slate-600"><Smartphone className="h-4 w-4 text-blue-600" /> Smartphone (app)</span><span className="font-bold text-slate-900" data-testid="admin-stat-smartphone">{n(data?.workers.smartphone)}</span></div>
                <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-slate-600"><PhoneCall className="h-4 w-4 text-blue-600" /> Basic phone (IVR)</span><span className="font-bold text-slate-900" data-testid="admin-stat-basic-phone">{n(data?.workers.basicPhone)}</span></div>
                <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-slate-600"><UsersRound className="h-4 w-4 text-blue-600" /> Active customers</span><span className="font-bold text-slate-900">{n(data?.customers.active)}</span></div>
              </div>
            </div>
            {!!data?.workers.pendingVerification && (
              <Link to="/admin/workers?verification=pending" className="group flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 transition-shadow hover:shadow-md" data-testid="admin-pending-callout">
                <ShieldAlert className="h-5 w-5" />
                <span className="flex-1 text-sm font-semibold">{data.workers.pendingVerification} worker{data.workers.pendingVerification === 1 ? "" : "s"} waiting for verification</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            )}
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
