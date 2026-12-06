import { useState } from "react";
import { Inbox, CalendarCheck, Wallet, Home, MapPin, Clock, PhoneCall, Smartphone } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import StatCard from "@/components/common/StatCard";
import SectionHeader from "@/components/common/SectionHeader";
import SampleDataBadge from "@/components/common/SampleDataBadge";
import ToggleSwitch from "@/components/common/ToggleSwitch";
import { Button } from "@/components/ui/button";
import { comingSoon } from "@/lib/comingSoon";
import { PLACEHOLDER_JOB_REQUESTS, PLACEHOLDER_WORKER, PLACEHOLDER_WORKER_STATS, type PlaceholderJobRequest } from "@/data/placeholders";

const STAT_ICONS = { requests: Inbox, bookings: CalendarCheck, earnings: Wallet } as const;

function OnlineToggle() {
  const [online, setOnline] = useState(true);
  return (
    <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-3 pr-1.5" data-testid="worker-online-status">
      <span className={online ? "h-2 w-2 rounded-full bg-emerald-500" : "h-2 w-2 rounded-full bg-slate-400"} />
      <span className="text-sm font-semibold text-slate-700" data-testid="worker-online-label">{online ? "Online" : "Offline"}</span>
      <ToggleSwitch
        checked={online}
        onChange={(next) => {
          setOnline(next);
          comingSoon("Saving your availability");
        }}
        label="Toggle online status"
        testId="worker-online-toggle"
      />
    </div>
  );
}

function JobRequestCard({ job }: { job: PlaceholderJobRequest }) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-start" data-testid={`job-request-${job.id}`}>
      <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Home className="h-6 w-6" /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold text-slate-900">{job.title}</h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {job.channel === "IVR" ? <PhoneCall className="h-3 w-3" /> : <Smartphone className="h-3 w-3" />} via {job.channel}
          </span>
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600"><MapPin className="h-4 w-4 text-slate-400" /> {job.location} ({job.distanceKm} km)</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><Clock className="h-4 w-4 text-slate-400" /> {job.when}</p>
      </div>
      <div className="flex flex-col gap-3 sm:items-end">
        <div className="sm:text-right">
          <p className="text-2xl font-bold text-slate-900">{job.offeredPrice}</p>
          <p className="text-xs text-slate-500">(Offered)</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="h-10 flex-1 border-blue-600 px-5 text-blue-600 hover:bg-blue-50 hover:text-blue-700 sm:flex-none" onClick={() => comingSoon("Price negotiation")} data-testid={`job-request-${job.id}-negotiate`}>
            Negotiate
          </Button>
          <Button className="h-10 flex-1 px-6 sm:flex-none" onClick={() => comingSoon("Accepting jobs")} data-testid={`job-request-${job.id}-accept`}>
            Accept
          </Button>
        </div>
      </div>
    </article>
  );
}

export default function WorkerDashboard() {
  return (
    <DashboardLayout
      role="worker"
      topbarRight={
        <>
          <OnlineToggle />
          <UserChip name={PLACEHOLDER_WORKER.fullName} initials="SJ" testId="topbar-worker-profile" />
        </>
      }
    >
      <div className="space-y-8 animate-fade-up" data-testid="worker-dashboard">
        <section>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 sm:text-[28px]" data-testid="worker-welcome-title">Welcome, {PLACEHOLDER_WORKER.firstName}! 👋</h1>
            <SampleDataBadge />
          </div>
          <p className="mt-1 text-slate-600">Here are your latest job opportunities.</p>
        </section>

        <section className="grid gap-4 sm:grid-cols-3" data-testid="worker-stats">
          {PLACEHOLDER_WORKER_STATS.map((s) => (
            <StatCard key={s.key} label={s.label} value={s.value} icon={STAT_ICONS[s.icon]} tone={s.tone} testId={`worker-stat-${s.key}`} />
          ))}
        </section>

        <section data-testid="worker-job-requests">
          <SectionHeader
            title="New Job Requests"
            action={<button type="button" onClick={() => comingSoon("All job requests")} className="text-sm font-semibold text-blue-600 hover:text-blue-700" data-testid="job-requests-view-all">View All</button>}
          >
            <SampleDataBadge />
          </SectionHeader>
          <div className="space-y-3">
            {PLACEHOLDER_JOB_REQUESTS.map((j) => <JobRequestCard key={j.id} job={j} />)}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
