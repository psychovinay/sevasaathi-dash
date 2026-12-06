import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { PhoneCall, Smartphone, Check, AlertCircle, Loader2 } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import FormField from "@/components/common/FormField";
import SimpleSelect from "@/components/common/SimpleSelect";
import WorkerProfileFields, { EMPTY_WORKER_PROFILE, parseSkills } from "@/components/worker/WorkerProfileFields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useCreateWorker } from "@/hooks/useAdmin";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { ACTIVATION_LABELS, VERIFICATION_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { ActivationStatus, VerificationStatus, WorkerChannel, WorkerProfileInput } from "@/types/api";

const TABS: { id: "basic_phone" | "smartphone"; label: string; icon: typeof PhoneCall }[] = [
  { id: "basic_phone", label: "Basic Phone Worker (IVR)", icon: PhoneCall },
  { id: "smartphone", label: "Smartphone Worker", icon: Smartphone },
];

const INFO: Record<WorkerChannel, { title: string; body: string; points: string[] }> = {
  basic_phone: {
    title: "Basic Phone Worker",
    body: "This worker will receive job opportunities via IVR calls and can accept or reject using keypad input.",
    points: ["IVR is always enabled", "No app login or password needed", "Calls in the preferred language"],
  },
  smartphone: {
    title: "Smartphone Worker",
    body: "This worker gets an app account. Share the email and temporary password with them so they can log in.",
    points: ["Logs in with email and password", "Sees job requests in the app", "Can be verified and activated here"],
  },
  proxy_managed: {
    title: "Proxy-Managed Worker",
    body: "This worker is represented by an authorized proxy who manages jobs and communications on their behalf.",
    points: ["Managed via Proxy Portal", "Actual worker identity is preserved", "Consent recorded and admin verified"],
  },
};

export default function AdminAddWorker() {
  const navigate = useNavigate();
  const [channel, setChannel] = useState<"basic_phone" | "smartphone">("basic_phone");
  const [fullName, setFullName] = useState("");
  const [account, setAccount] = useState({ email: "", password: "" });
  const [profile, setProfile] = useState<WorkerProfileInput>(EMPTY_WORKER_PROFILE);
  const [skillsText, setSkillsText] = useState("");
  const [verificationStatus, setVerification] = useState<VerificationStatus>("verified");
  const [activationStatus, setActivation] = useState<ActivationStatus>("active");
  const mutation = useCreateWorker();
  const errors = fieldErrors(mutation.error);
  const info = INFO[channel];

  const onVerification = (v: VerificationStatus) => {
    setVerification(v);
    if (v !== "verified") setActivation("inactive");
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const common = { ...profile, skills: parseSkills(skillsText), fullName, verificationStatus, activationStatus };
    mutation.mutate(channel === "basic_phone" ? { ...common, channel } : { ...common, channel, ...account }, {
      onSuccess: (w) => {
        toast.success(`${w.fullName} registered`, { description: w.ivrEnabled ? "IVR job calls enabled" : "App account created" });
        navigate("/admin/workers");
      },
    });
  };

  return (
    <DashboardLayout role="admin" topbarRight={<UserChip />}>
      <div className="space-y-6 animate-fade-up" data-testid="admin-add-worker">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-[26px]" data-testid="admin-add-worker-title">Add Worker <span className="font-semibold text-slate-500">(Basic Phone / Assisted Registration)</span></h1>
          <p className="mt-1 text-sm text-slate-600">Register workers on their behalf — including those without a smartphone.</p>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
          <form className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6" onSubmit={onSubmit} noValidate data-testid="add-worker-form">
            <div className="grid gap-2 sm:grid-cols-2" role="tablist" aria-label="Worker type">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={channel === t.id}
                  onClick={() => { setChannel(t.id); mutation.reset(); }}
                  data-testid={`add-worker-tab-${t.id}`}
                  className={cn(
                    "inline-flex h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-colors duration-150",
                    channel === t.id ? "border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/25" : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/50",
                  )}
                >
                  <t.icon className="h-4 w-4" /> {t.label}
                </button>
              ))}
            </div>

            {mutation.isError && (
              <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert" data-testid="add-worker-error">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {errorMessage(mutation.error)}
              </div>
            )}

            <div className="mt-6 grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <FormField label="Full Name" required error={errors.fullName} className="sm:col-span-2">
                <Input className="h-11" placeholder="e.g. Sunita Sharma" value={fullName} onChange={(e) => setFullName(e.target.value)} aria-invalid={!!errors.fullName || undefined} data-testid="add-worker-full-name-input" />
              </FormField>
              {channel === "smartphone" && (
                <>
                  <FormField label="Login Email" required error={errors.email}>
                    <Input className="h-11" type="email" placeholder="worker@example.com" value={account.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} data-testid="add-worker-email-input" />
                  </FormField>
                  <FormField label="Temporary Password" required error={errors.password} hint="At least 8 characters — share it with the worker">
                    <Input className="h-11" type="text" autoComplete="off" placeholder="Min. 8 characters" value={account.password} onChange={(e) => setAccount({ ...account, password: e.target.value })} data-testid="add-worker-password-input" />
                  </FormField>
                </>
              )}
            </div>
            <div className="mt-4">
              <WorkerProfileFields value={profile} onChange={setProfile} errors={errors} skillsText={skillsText} onSkillsTextChange={setSkillsText} testIdPrefix="add-worker" />
            </div>

            <div className="mt-5 grid gap-x-5 gap-y-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
              <FormField label="Verification Status" required error={errors.verificationStatus}>
                <SimpleSelect value={verificationStatus} onChange={(v) => onVerification(v as VerificationStatus)} options={(Object.keys(VERIFICATION_LABELS) as VerificationStatus[]).map((v) => ({ value: v, label: VERIFICATION_LABELS[v] }))} placeholder="Select" testId="add-worker-verification-select" />
              </FormField>
              <FormField label="Activation Status" required error={errors.activationStatus} hint={verificationStatus !== "verified" ? "Only verified workers can be activated" : undefined}>
                <SimpleSelect
                  value={activationStatus}
                  onChange={(v) => setActivation(v as ActivationStatus)}
                  options={(Object.keys(ACTIVATION_LABELS) as ActivationStatus[]).filter((a) => verificationStatus === "verified" || a === "inactive").map((a) => ({ value: a, label: ACTIVATION_LABELS[a] }))}
                  placeholder="Select"
                  testId="add-worker-activation-select"
                />
              </FormField>
            </div>

            {channel === "basic_phone" && (
              <label className="mt-5 flex items-center gap-2.5 text-sm text-slate-700" data-testid="add-worker-ivr-row">
                <Checkbox checked disabled data-testid="add-worker-ivr-checkbox" />
                Enable IVR Job Notifications (always on for basic phone — no app login)
              </label>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" className="h-10 px-5" onClick={() => navigate("/admin/workers")} data-testid="add-worker-cancel-button">Cancel</Button>
              <Button type="submit" className="h-10 px-5" disabled={mutation.isPending} data-testid="add-worker-submit-button">
                {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Register Worker
              </Button>
            </div>
          </form>

          <aside className="h-fit rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-[var(--shadow-card)]" data-testid="add-worker-info-card">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              {channel === "basic_phone" ? <PhoneCall className="h-7 w-7" /> : <Smartphone className="h-7 w-7" />}
            </span>
            <h2 className="mt-4 text-lg font-bold text-slate-900" data-testid="add-worker-info-title">{info.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{info.body}</p>
            <ul className="mt-5 space-y-2 text-left">
              {info.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2 text-sm text-slate-700"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {pt}</li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}
