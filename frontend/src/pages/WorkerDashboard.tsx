import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Inbox, CalendarCheck, CheckCircle2, Home, MapPin, Clock, IndianRupee } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import StatCard from "@/components/common/StatCard";
import SectionHeader from "@/components/common/SectionHeader";
import ToggleSwitch from "@/components/common/ToggleSwitch";
import { Button } from "@/components/ui/button";
import { comingSoon } from "@/lib/comingSoon";
import { useMe } from "@/hooks/useAuth";
import { useWorkerBookings, useRespondBooking } from "@/hooks/useBookings";
import { ActivationBadge, VerificationBadge } from "@/components/common/StatusBadge";
import { DAY_LABELS, SHIFT_LABELS, formatPhone, useCategoryName } from "@/lib/labels";
import type { Booking, WorkerProfile } from "@/types/api";
import { ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";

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

function JobRequestCard({ job }: { job: Booking }) {
  const categoryName = useCategoryName();
  const respond = useRespondBooking();
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-start" data-testid={`job-request-${job.id}`}>
      <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Home className="h-6 w-6" /></span>
      <div className="min-w-0 flex-1">
        <h3 className="font-bold text-slate-900">{categoryName(job.serviceCategory)}</h3>
        <p className="mt-0.5 text-sm font-medium text-slate-700">{job.customer?.name ?? "Customer"}{job.customer?.phone ? ` · ${formatPhone(job.customer.phone)}` : ""}</p>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600"><MapPin className="h-4 w-4 text-slate-400" /> {job.area}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><Clock className="h-4 w-4 text-slate-400" /> {job.scheduledDate ? `For ${new Date(job.scheduledDate).toLocaleDateString("en-IN")}` : "No preferred date"}</p>
      </div>
      <div className="flex flex-col gap-3 sm:items-end">
        {job.offeredPrice != null && (
          <div className="sm:text-right">
            <p className="flex items-center gap-1 text-2xl font-bold text-slate-900"><IndianRupee className="h-5 w-5" />{job.offeredPrice}</p>
            <p className="text-xs text-slate-500">(Offered)</p>
          </div>
        )}
        <div className="flex gap-2">
          <Button variant="outline" className="h-10 flex-1 border-red-200 px-5 text-red-600 hover:bg-red-50 hover:text-red-700 sm:flex-none" onClick={() => respond.mutate({ id: job.id, status: "rejected" })} disabled={respond.isPending} data-testid={`job-request-${job.id}-reject`}>
            Decline
          </Button>
          <Button className="h-10 flex-1 px-6 sm:flex-none" onClick={() => respond.mutate({ id: job.id, status: "accepted" })} disabled={respond.isPending} data-testid={`job-request-${job.id}-accept`}>
            Accept
          </Button>
        </div>
      </div>
    </article>
  );
}

function ProfileStatusCard({ profile }: { profile: WorkerProfile }) {
  const categoryName = useCategoryName();
  const live = profile.verificationStatus === "verified" && profile.activationStatus === "active";
  const banner =
    profile.verificationStatus === "pending"
      ? { icon: ShieldAlert, tone: "border-amber-200 bg-amber-50 text-amber-800", title: "Your profile is awaiting verification", body: "Our team will review your details shortly. You'll start receiving jobs once you're verified and activated." }
      : profile.verificationStatus === "rejected"
        ? { icon: ShieldX, tone: "border-red-200 bg-red-50 text-red-800", title: "Your profile could not be verified", body: "Please contact SevaSaathi support to update your details." }
        : live
          ? { icon: ShieldCheck, tone: "border-emerald-200 bg-emerald-50 text-emerald-800", title: "You're verified and active", body: "Customers near you can now find your profile." }
          : { icon: ShieldAlert, tone: "border-slate-200 bg-slate-50 text-slate-700", title: "You're verified but currently inactive", body: "An admin has paused your profile. Contact support to reactivate it." };
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)]" data-testid="worker-profile-card">
      <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${banner.tone}`} data-testid="worker-status-banner">
        <banner.icon className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="text-sm font-bold">{banner.title}</p>
          <p className="text-sm opacity-90">{banner.body}</p>
        </div>
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div><dt className="text-xs text-slate-500">Status</dt><dd className="mt-1 flex gap-1.5"><VerificationBadge status={profile.verificationStatus} testId="worker-verification-badge" /><ActivationBadge status={profile.activationStatus} testId="worker-activation-badge" /></dd></div>
        <div><dt className="text-xs text-slate-500">Service</dt><dd className="mt-0.5 font-semibold text-slate-900" data-testid="worker-profile-category">{categoryName(profile.serviceCategory)} · {profile.experienceYears} yrs</dd></div>
        <div><dt className="text-xs text-slate-500">Area</dt><dd className="mt-0.5 font-semibold text-slate-900">{profile.location.area}{profile.location.city ? `, ${profile.location.city}` : ""}</dd></div>
        <div><dt className="text-xs text-slate-500">Availability</dt><dd className="mt-0.5 font-semibold text-slate-900">{profile.availability.days.map((d) => DAY_LABELS[d]).join(", ")} · {SHIFT_LABELS[profile.availability.shift].split(" (")[0]}</dd></div>
        <div><dt className="text-xs text-slate-500">Mobile</dt><dd className="mt-0.5 font-semibold text-slate-900">{formatPhone(profile.phone)}</dd></div>
        <div><dt className="text-xs text-slate-500">Language</dt><dd className="mt-0.5 font-semibold text-slate-900">{profile.preferredLanguage}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Skills</dt><dd className="mt-0.5 font-semibold text-slate-900">{profile.skills.length ? profile.skills.join(", ") : "—"}</dd></div>
      </dl>
    </section>
  );
}

export default function WorkerDashboard() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const { data: bookings } = useWorkerBookings();
  const firstName = me?.user.name.split(" ")[0] ?? "";
  const pending = bookings?.filter((b) => b.status === "pending") ?? [];
  const accepted = bookings?.filter((b) => b.status === "accepted") ?? [];
  const completed = bookings?.filter((b) => b.status === "completed") ?? [];

  return (
    <DashboardLayout
      role="worker"
      topbarRight={
        <>
          <OnlineToggle />
          <UserChip />
        </>
      }
    >
      <div className="space-y-8 animate-fade-up" data-testid="worker-dashboard">
        <section>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 sm:text-[28px]" data-testid="worker-welcome-title">Welcome, {firstName}! 👋</h1>
          </div>
          <p className="mt-1 text-slate-600">Here are your latest job opportunities.</p>
        </section>

        {me?.workerProfile && <ProfileStatusCard profile={me.workerProfile} />}

        <SectionHeader title="Your activity" className="-mb-4" />
        <section className="grid gap-4 sm:grid-cols-3" data-testid="worker-stats">
          <StatCard label="New Requests" value={String(pending.length)} icon={Inbox} tone="blue" testId="worker-stat-new-requests" />
          <StatCard label="Active Bookings" value={String(accepted.length)} icon={CalendarCheck} tone="indigo" testId="worker-stat-active-bookings" />
          <StatCard label="Completed Jobs" value={String(completed.length)} icon={CheckCircle2} tone="green" testId="worker-stat-completed-jobs" />
        </section>

        <section data-testid="worker-job-requests">
          <SectionHeader
            title="New Job Requests"
            action={<button type="button" onClick={() => navigate("/worker/bookings")} className="text-sm font-semibold text-blue-600 hover:text-blue-700" data-testid="job-requests-view-all">View All</button>}
          />
          {pending.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center" data-testid="worker-job-requests-empty">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Inbox className="h-6 w-6" /></span>
              <p className="mt-3 font-semibold text-slate-800">No new job requests</p>
              <p className="mt-1 max-w-sm text-sm text-slate-500">Customers who book you will show up here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pending.slice(0, 3).map((j) => <JobRequestCard key={j.id} job={j} />)}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}

