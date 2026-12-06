import { useState, type ReactNode } from "react";
import { PhoneCall, Smartphone, MapPin, Check } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useServiceCategories } from "@/hooks/useApi";
import { comingSoon } from "@/lib/comingSoon";
import { cn } from "@/lib/utils";
import { PLACEHOLDER_EXPERIENCE, PLACEHOLDER_LANGUAGES, PLACEHOLDER_SERVICE_NAMES } from "@/data/placeholders";

type WorkerType = "ivr" | "smartphone";

const TABS: { id: WorkerType; label: string; icon: typeof PhoneCall }[] = [
  { id: "ivr", label: "Basic Phone Worker (IVR)", icon: PhoneCall },
  { id: "smartphone", label: "Smartphone Worker", icon: Smartphone },
];

const INFO: Record<WorkerType, { title: string; body: string; points: string[] }> = {
  ivr: {
    title: "Basic Phone Worker",
    body: "This worker will receive job opportunities via IVR calls and can accept or reject using keypad input.",
    points: ["Voice calls in the preferred language", "Press 1 to accept, 2 to decline", "SMS confirmation after booking"],
  },
  smartphone: {
    title: "Smartphone Worker",
    body: "This worker will use the SevaSaathi app to view job requests, negotiate prices and track earnings.",
    points: ["App invite sent by SMS", "In-app job alerts", "Negotiate and chat with customers"],
  },
};

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-slate-700">
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      {children}
    </div>
  );
}

function SimpleSelect({ value, onChange, options, testId, placeholder }: { value: string; onChange: (v: string) => void; options: string[]; testId: string; placeholder: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full bg-white data-[size=default]:h-11" data-testid={testId}>
        <SelectValue>{(v) => (v ? (v as string) : <span className="text-slate-400">{placeholder}</span>)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

const EMPTY = { fullName: "", mobile: "", category: "", experience: "", area: "", language: "" };

export default function AdminDashboard() {
  const [tab, setTab] = useState<WorkerType>("ivr");
  const [form, setForm] = useState(EMPTY);
  const [ivrAlerts, setIvrAlerts] = useState(true);
  const [appInvite, setAppInvite] = useState(true);
  const { data } = useServiceCategories();
  const categories = data && data.length > 0 ? data.map((c) => c.name) : PLACEHOLDER_SERVICE_NAMES;
  const set = (k: keyof typeof EMPTY) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const info = INFO[tab];

  return (
    <DashboardLayout role="admin" topbarRight={<UserChip name="Admin" initials="AD" testId="topbar-admin-profile" />}>
      <div className="space-y-6 animate-fade-up" data-testid="admin-dashboard">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-[26px]" data-testid="admin-add-worker-title">Add Worker <span className="font-semibold text-slate-500">(Basic Phone / Assisted Registration)</span></h1>
          <p className="mt-1 text-sm text-slate-600">Register workers on their behalf — including those without a smartphone.</p>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
          <form
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6"
            onSubmit={(e) => {
              e.preventDefault();
              comingSoon("Worker registration");
            }}
            data-testid="add-worker-form"
          >
            <div className="grid gap-2 sm:grid-cols-2" role="tablist" aria-label="Worker type">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  data-testid={`add-worker-tab-${t.id}`}
                  className={cn(
                    "inline-flex h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-colors duration-150",
                    tab === t.id ? "border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/25" : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/50",
                  )}
                >
                  <t.icon className="h-4 w-4" /> {t.label}
                </button>
              ))}
            </div>

            <div className="mt-6 grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <Field label="Full Name" required>
                <Input className="h-11" placeholder="e.g. Sunita Sharma" value={form.fullName} onChange={(e) => set("fullName")(e.target.value)} data-testid="add-worker-full-name-input" />
              </Field>
              <Field label="Mobile Number" required>
                <Input className="h-11" type="tel" inputMode="tel" placeholder="+91 98765 43210" value={form.mobile} onChange={(e) => set("mobile")(e.target.value)} data-testid="add-worker-mobile-input" />
              </Field>
              <Field label="Service Category" required>
                <SimpleSelect value={form.category} onChange={set("category")} options={categories} placeholder="Select category" testId="add-worker-category-select" />
              </Field>
              <Field label="Experience">
                <SimpleSelect value={form.experience} onChange={set("experience")} options={PLACEHOLDER_EXPERIENCE} placeholder="Select experience" testId="add-worker-experience-select" />
              </Field>
              <Field label="Service Area / Location" required>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input className="h-11 pl-9" placeholder="e.g. Kalyan East" value={form.area} onChange={(e) => set("area")(e.target.value)} data-testid="add-worker-area-input" />
                </div>
              </Field>
              <Field label="Preferred Language" required>
                <SimpleSelect value={form.language} onChange={set("language")} options={PLACEHOLDER_LANGUAGES} placeholder="Select language" testId="add-worker-language-select" />
              </Field>
            </div>

            <label className="mt-5 flex items-center gap-2.5 text-sm text-slate-700">
              {tab === "ivr" ? (
                <>
                  <Checkbox checked={ivrAlerts} onCheckedChange={(c) => setIvrAlerts(c === true)} data-testid="add-worker-ivr-checkbox" />
                  Enable IVR Job Notifications (For Basic Phone)
                </>
              ) : (
                <>
                  <Checkbox checked={appInvite} onCheckedChange={(c) => setAppInvite(c === true)} data-testid="add-worker-app-invite-checkbox" />
                  Send app download link by SMS
                </>
              )}
            </label>

            <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" className="h-10 px-5" onClick={() => setForm(EMPTY)} data-testid="add-worker-cancel-button">Cancel</Button>
              <Button type="submit" className="h-10 px-5" data-testid="add-worker-submit-button">Register Worker</Button>
            </div>
            <p className="mt-3 text-right text-xs text-slate-400">Saving workers is enabled in Phase 2 — this form does not store data yet.</p>
          </form>

          <aside className="h-fit rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-[var(--shadow-card)]" data-testid="add-worker-info-card">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              {tab === "ivr" ? <PhoneCall className="h-7 w-7" /> : <Smartphone className="h-7 w-7" />}
            </span>
            <h2 className="mt-4 text-lg font-bold text-slate-900" data-testid="add-worker-info-title">{info.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{info.body}</p>
            <ul className="mt-5 space-y-2 text-left">
              {info.points.map((p) => (
                <li key={p} className="flex items-start gap-2 text-sm text-slate-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {p}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}
