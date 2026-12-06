import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import FormField from "@/components/common/FormField";
import SimpleSelect from "@/components/common/SimpleSelect";
import ToggleSwitch from "@/components/common/ToggleSwitch";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/useAuth";
import { useUpdateAvailability } from "@/hooks/useWorkerExtras";
import { useUpdateWorkerProfile } from "@/hooks/useProfile";
import { SHIFT_LABELS, DAY_LABELS } from "@/lib/labels";
import { SHIFTS, WEEK_DAYS, type Shift, type WeekDay } from "@/types/api";
import { cn } from "@/lib/utils";

export default function WorkerAvailability() {
  const { data: me } = useMe();
  const toggleOnline = useUpdateAvailability();
  const updateSchedule = useUpdateWorkerProfile();
  const profile = me?.workerProfile;
  const [shift, setShift] = useState<Shift>(profile?.availability.shift ?? "flexible");
  const [days, setDays] = useState<WeekDay[]>(profile?.availability.days ?? []);
  const online = profile?.isOnline ?? true;

  if (!profile) {
    return (
      <DashboardLayout role="worker" topbarRight={<UserChip showBell />}>
        <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading…</p>
      </DashboardLayout>
    );
  }

  const toggleDay = (d: WeekDay) => setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : WEEK_DAYS.filter((x) => prev.includes(x) || x === d)));
  const saveSchedule = () => updateSchedule.mutate({ availability: { days, shift } });

  return (
    <DashboardLayout role="worker" topbarRight={<UserChip showBell />}>
      <div className="max-w-xl space-y-6 animate-fade-up" data-testid="worker-availability-page">
        <div>
          <Link to="/worker" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700" data-testid="worker-availability-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-[26px]">Availability</h1>
          <p className="mt-1 text-sm text-slate-600">Go offline any time to stop new job requests, and keep your weekly schedule up to date.</p>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]" data-testid="worker-availability-online-card">
          <div>
            <p className="font-semibold text-slate-900">{online ? "You're online" : "You're offline"}</p>
            <p className="mt-0.5 text-sm text-slate-500">{online ? "Customers can send you new job requests." : "New job requests are paused until you go online again."}</p>
          </div>
          <ToggleSwitch checked={online} onChange={(next) => toggleOnline.mutate({ isOnline: next })} label="Toggle online status" testId="worker-availability-online-toggle" />
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
          <h2 className="font-bold text-slate-900">Weekly Schedule</h2>
          <FormField label="Working Hours" required>
            <SimpleSelect value={shift} onChange={(v) => setShift(v as Shift)} options={SHIFTS.map((s) => ({ value: s, label: SHIFT_LABELS[s] }))} placeholder="Select hours" testId="worker-availability-shift-select" />
          </FormField>
          <FormField label="Available Days" required>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Available days">
              {WEEK_DAYS.map((d) => {
                const on = days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleDay(d)}
                    data-testid={`worker-availability-day-${d}`}
                    className={cn(
                      "h-10 min-w-14 rounded-lg border px-3 text-sm font-semibold transition-colors duration-150",
                      on ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-500 hover:border-blue-200",
                    )}
                  >
                    {DAY_LABELS[d]}
                  </button>
                );
              })}
            </div>
          </FormField>
          <Button className="h-11 px-6 font-semibold" onClick={saveSchedule} disabled={updateSchedule.isPending || days.length === 0} data-testid="worker-availability-save-button">
            {updateSchedule.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save schedule
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
