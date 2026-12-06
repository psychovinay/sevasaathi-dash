import type { LucideIcon } from "lucide-react";
import { Sparkles, SprayCan, Wrench, Zap, Hammer, Paintbrush, Briefcase } from "lucide-react";
import type { ServiceColor } from "@/types/api";
import { cn } from "@/lib/utils";

// Maps the backend's `icon` key to a lucide glyph, and `color` to tile tones.
const ICONS: Record<string, LucideIcon> = {
  maid: Sparkles,
  cleaning: SprayCan,
  plumbing: Wrench,
  electrical: Zap,
  carpentry: Hammer,
  painting: Paintbrush,
};

const TONES: Record<ServiceColor, string> = {
  blue: "bg-blue-50 text-blue-600",
  purple: "bg-violet-50 text-violet-600",
  sky: "bg-sky-50 text-sky-600",
  amber: "bg-amber-50 text-amber-500",
  orange: "bg-orange-50 text-orange-500",
  indigo: "bg-indigo-50 text-indigo-600",
  green: "bg-emerald-50 text-emerald-600",
};

interface ServiceIconProps {
  icon: string;
  color: ServiceColor;
  className?: string;
  size?: "md" | "lg";
}

export default function ServiceIcon({ icon, color, className, size = "md" }: ServiceIconProps) {
  const Icon = ICONS[icon] ?? Briefcase;
  return (
    <span className={cn("inline-flex items-center justify-center rounded-xl", size === "lg" ? "h-14 w-14" : "h-11 w-11", TONES[color] ?? TONES.blue, className)}>
      <Icon className={size === "lg" ? "h-7 w-7" : "h-5 w-5"} strokeWidth={2} />
    </span>
  );
}
