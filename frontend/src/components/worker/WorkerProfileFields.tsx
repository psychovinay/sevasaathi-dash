import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import FormField from "@/components/common/FormField";
import SimpleSelect from "@/components/common/SimpleSelect";
import { useServiceCategories } from "@/hooks/useApi";
import { DAY_LABELS, SHIFT_LABELS } from "@/lib/labels";
import { LANGUAGES, SHIFTS, WEEK_DAYS, type Shift, type WeekDay, type WorkerProfileInput } from "@/types/api";
import { cn } from "@/lib/utils";

export const EMPTY_WORKER_PROFILE: WorkerProfileInput = {
  phone: "",
  skills: [],
  serviceCategory: "",
  experienceYears: 0,
  location: { area: "", city: "", pincode: "" },
  preferredLanguage: "",
  availability: { days: ["mon", "tue", "wed", "thu", "fri", "sat"], shift: "full_day" },
};

const EXPERIENCE = [0, 1, 2, 3, 4, 5, 7, 10, 15, 20].map((n) => ({ value: String(n), label: n === 0 ? "Less than 1 year" : `${n}${n >= 20 ? "+" : ""} year${n === 1 ? "" : "s"}` }));

interface Props {
  value: WorkerProfileInput;
  onChange: (next: WorkerProfileInput) => void;
  errors: Record<string, string>;
  /** Skills are typed as comma-separated text; the parent keeps the raw string. */
  skillsText: string;
  onSkillsTextChange: (t: string) => void;
  testIdPrefix: string;
}

export const parseSkills = (t: string) => t.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 15);

// Shared worker-profile fields: used by worker self-registration, Google onboarding and admin Add Worker.
export default function WorkerProfileFields({ value, onChange, errors, skillsText, onSkillsTextChange, testIdPrefix: p }: Props) {
  const { data: categories } = useServiceCategories();
  const set = <K extends keyof WorkerProfileInput>(k: K, v: WorkerProfileInput[K]) => onChange({ ...value, [k]: v });
  const toggleDay = (d: WeekDay) => {
    const days = value.availability.days.includes(d) ? value.availability.days.filter((x) => x !== d) : [...value.availability.days, d];
    set("availability", { ...value.availability, days: WEEK_DAYS.filter((x) => days.includes(x)) });
  };

  return (
    <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
      <FormField label="Mobile Number" required error={errors.phone} hint="10-digit Indian mobile number">
        <Input className="h-11" type="tel" inputMode="tel" placeholder="98765 43210" value={value.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errors.phone || undefined} data-testid={`${p}-phone-input`} />
      </FormField>
      <FormField label="Service Category" required error={errors.serviceCategory}>
        <SimpleSelect
          value={value.serviceCategory}
          onChange={(v) => set("serviceCategory", v)}
          options={(categories ?? []).map((c) => ({ value: c.slug, label: c.name }))}
          placeholder={categories ? "Select category" : "Loading categories…"}
          invalid={!!errors.serviceCategory}
          testId={`${p}-category-select`}
        />
      </FormField>
      <FormField label="Skills" error={errors.skills} hint="Separate with commas, e.g. Tap repair, Pipe fitting">
        <Input className="h-11" placeholder="Tap repair, Pipe fitting" value={skillsText} onChange={(e) => onSkillsTextChange(e.target.value)} data-testid={`${p}-skills-input`} />
      </FormField>
      <FormField label="Experience" required error={errors.experienceYears}>
        <SimpleSelect value={String(value.experienceYears)} onChange={(v) => set("experienceYears", Number(v))} options={EXPERIENCE} placeholder="Select experience" testId={`${p}-experience-select`} />
      </FormField>
      <FormField label="Service Area / Location" required error={errors["location.area"]}>
        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input className="h-11 pl-9" placeholder="e.g. Kalyan East" value={value.location.area} onChange={(e) => set("location", { ...value.location, area: e.target.value })} aria-invalid={!!errors["location.area"] || undefined} data-testid={`${p}-area-input`} />
        </div>
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="City" error={errors["location.city"]}>
          <Input className="h-11" placeholder="Kalyan" value={value.location.city} onChange={(e) => set("location", { ...value.location, city: e.target.value })} data-testid={`${p}-city-input`} />
        </FormField>
        <FormField label="Pincode" error={errors["location.pincode"]}>
          <Input className="h-11" inputMode="numeric" maxLength={6} placeholder="421306" value={value.location.pincode} onChange={(e) => set("location", { ...value.location, pincode: e.target.value.replace(/\D/g, "") })} aria-invalid={!!errors["location.pincode"] || undefined} data-testid={`${p}-pincode-input`} />
        </FormField>
      </div>
      <FormField label="Preferred Language" required error={errors.preferredLanguage}>
        <SimpleSelect value={value.preferredLanguage} onChange={(v) => set("preferredLanguage", v as WorkerProfileInput["preferredLanguage"])} options={LANGUAGES.map((l) => ({ value: l, label: l }))} placeholder="Select language" invalid={!!errors.preferredLanguage} testId={`${p}-language-select`} />
      </FormField>
      <FormField label="Working Hours" required error={errors["availability.shift"]}>
        <SimpleSelect value={value.availability.shift} onChange={(v) => set("availability", { ...value.availability, shift: v as Shift })} options={SHIFTS.map((s) => ({ value: s, label: SHIFT_LABELS[s] }))} placeholder="Select hours" testId={`${p}-shift-select`} />
      </FormField>
      <FormField label="Available Days" required error={errors["availability.days"]} className="sm:col-span-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Available days">
          {WEEK_DAYS.map((d) => {
            const on = value.availability.days.includes(d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                onClick={() => toggleDay(d)}
                data-testid={`${p}-day-${d}`}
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
  );
}
