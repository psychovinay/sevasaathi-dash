import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, MapPin } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import FormField from "@/components/common/FormField";
import AvatarUploader from "@/components/common/AvatarUploader";
import SimpleSelect from "@/components/common/SimpleSelect";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/useAuth";
import { useChangePassword, useUpdateWorkerProfile } from "@/hooks/useProfile";
import { useCategoryName, SHIFT_LABELS, DAY_LABELS } from "@/lib/labels";
import { fieldErrors } from "@/lib/errors";
import { LANGUAGES, SHIFTS, WEEK_DAYS, type Shift, type WeekDay } from "@/types/api";
import { cn } from "@/lib/utils";

const EXPERIENCE = [0, 1, 2, 3, 4, 5, 7, 10, 15, 20].map((n) => ({ value: String(n), label: n === 0 ? "Less than 1 year" : `${n}${n >= 20 ? "+" : ""} year${n === 1 ? "" : "s"}` }));

function WorkerDetailsCard() {
  const { data: me } = useMe();
  const categoryName = useCategoryName();
  const update = useUpdateWorkerProfile();
  const profile = me?.workerProfile;
  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [skillsText, setSkillsText] = useState(profile?.skills.join(", ") ?? "");
  const [experienceYears, setExperienceYears] = useState(profile?.experienceYears ?? 0);
  const [area, setArea] = useState(profile?.location.area ?? "");
  const [city, setCity] = useState(profile?.location.city ?? "");
  const [pincode, setPincode] = useState(profile?.location.pincode ?? "");
  const [preferredLanguage, setPreferredLanguage] = useState(profile?.preferredLanguage ?? "");
  const [shift, setShift] = useState<Shift>(profile?.availability.shift ?? "flexible");
  const [days, setDays] = useState<WeekDay[]>(profile?.availability.days ?? []);
  const errors = fieldErrors(update.error);

  if (!profile) return null;

  const toggleDay = (d: WeekDay) => setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : WEEK_DAYS.filter((x) => prev.includes(x) || x === d)));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    update.mutate({
      fullName,
      skills: skillsText.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 15),
      experienceYears,
      location: { area, city, pincode },
      preferredLanguage: preferredLanguage as (typeof LANGUAGES)[number],
      availability: { days, shift },
    });
  };

  return (
    <form className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]" onSubmit={onSubmit} data-testid="worker-profile-details-form">
      <h2 className="font-bold text-slate-900">My Profile</h2>
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        <FormField label="Full Name" required error={errors.fullName}>
          <Input className="h-11" value={fullName} onChange={(e) => setFullName(e.target.value)} data-testid="worker-profile-fullname-input" />
        </FormField>
        <FormField label="Mobile Number" hint="Can't be changed after registration">
          <Input className="h-11 bg-slate-50 text-slate-500" value={profile.phone} disabled data-testid="worker-profile-phone-input" />
        </FormField>
        <FormField label="Service Category" hint="Can't be changed after registration">
          <Input className="h-11 bg-slate-50 text-slate-500" value={categoryName(profile.serviceCategory)} disabled data-testid="worker-profile-category-input" />
        </FormField>
        <FormField label="Experience" required>
          <SimpleSelect value={String(experienceYears)} onChange={(v) => setExperienceYears(Number(v))} options={EXPERIENCE} placeholder="Select experience" testId="worker-profile-experience-select" />
        </FormField>
        <FormField label="Skills" error={errors.skills} hint="Separate with commas" className="sm:col-span-2">
          <Input className="h-11" placeholder="Tap repair, Pipe fitting" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} data-testid="worker-profile-skills-input" />
        </FormField>
        <FormField label="Service Area / Location" required error={errors["location.area"]}>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="h-11 pl-9" value={area} onChange={(e) => setArea(e.target.value)} data-testid="worker-profile-area-input" />
          </div>
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="City">
            <Input className="h-11" value={city} onChange={(e) => setCity(e.target.value)} data-testid="worker-profile-city-input" />
          </FormField>
          <FormField label="Pincode">
            <Input className="h-11" inputMode="numeric" maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))} data-testid="worker-profile-pincode-input" />
          </FormField>
        </div>
        <FormField label="Preferred Language" required error={errors.preferredLanguage}>
          <SimpleSelect value={preferredLanguage} onChange={setPreferredLanguage} options={LANGUAGES.map((l) => ({ value: l, label: l }))} placeholder="Select language" testId="worker-profile-language-select" />
        </FormField>
        <FormField label="Working Hours" required>
          <SimpleSelect value={shift} onChange={(v) => setShift(v as Shift)} options={SHIFTS.map((s) => ({ value: s, label: SHIFT_LABELS[s] }))} placeholder="Select hours" testId="worker-profile-shift-select" />
        </FormField>
        <FormField label="Available Days" required error={errors["availability.days"]} className="sm:col-span-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Available days">
            {WEEK_DAYS.map((d) => {
              const on = days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleDay(d)}
                  data-testid={`worker-profile-day-${d}`}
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
      </div>
      <Button type="submit" className="h-11 px-6 font-semibold" disabled={update.isPending} data-testid="worker-profile-save-button">
        {update.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
      </Button>
    </form>
  );
}

function PasswordCard() {
  const { data: me } = useMe();
  const changePassword = useChangePassword();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  if (!me?.user.authProviders.includes("password")) return null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    changePassword.mutate(
      { currentPassword, newPassword },
      { onSuccess: () => { setCurrentPassword(""); setNewPassword(""); } },
    );
  };

  return (
    <form className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]" onSubmit={onSubmit} data-testid="worker-profile-password-form">
      <h2 className="font-bold text-slate-900">Change Password</h2>
      <FormField label="Current Password" required>
        <Input className="h-11" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} data-testid="worker-profile-current-password-input" />
      </FormField>
      <FormField label="New Password" required hint="At least 8 characters">
        <Input className="h-11" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} data-testid="worker-profile-new-password-input" />
      </FormField>
      <Button type="submit" className="h-11 px-6 font-semibold" disabled={changePassword.isPending || !currentPassword || newPassword.length < 8} data-testid="worker-profile-change-password-button">
        {changePassword.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Change password
      </Button>
    </form>
  );
}

export default function WorkerProfile() {
  return (
    <DashboardLayout role="worker" topbarRight={<UserChip showBell />}>
      <div className="max-w-2xl space-y-6 animate-fade-up" data-testid="worker-profile-page">
        <div>
          <Link to="/worker" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700" data-testid="worker-profile-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-[26px]">My Profile</h1>
        </div>
        <AvatarUploader testIdPrefix="worker-profile" />
        <WorkerDetailsCard />
        <PasswordCard />
      </div>
    </DashboardLayout>
  );
}
