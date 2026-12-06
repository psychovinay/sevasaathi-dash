import { useServiceCategories } from "@/hooks/useApi";
import type { Shift, VerificationStatus, ActivationStatus, WeekDay } from "@/types/api";

export const SHIFT_LABELS: Record<Shift, string> = {
  morning: "Morning (6 AM – 12 PM)",
  afternoon: "Afternoon (12 – 5 PM)",
  evening: "Evening (5 – 10 PM)",
  full_day: "Full day",
  flexible: "Flexible",
};

export const DAY_LABELS: Record<WeekDay, string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" };

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = { pending: "Pending", verified: "Verified", rejected: "Rejected" };
export const ACTIVATION_LABELS: Record<ActivationStatus, string> = { active: "Active", inactive: "Inactive" };

// slug → display name for service categories (falls back to the slug while loading).
export function useCategoryName() {
  const { data } = useServiceCategories();
  return (slug: string) => data?.find((c) => c.slug === slug)?.name ?? slug;
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const formatPhone = (p: string) => (p.startsWith("+91") && p.length === 13 ? `+91 ${p.slice(3, 8)} ${p.slice(8)}` : p);
