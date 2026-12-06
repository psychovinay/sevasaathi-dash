import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

// Marks a region whose content is placeholder data (src/data/placeholders.ts).
export default function SampleDataBadge({ className, label = "Sample data" }: { className?: string; label?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700", className)}
      title="Placeholder content for the Phase 1 layout — not real data"
      data-testid="sample-data-badge"
    >
      <FlaskConical className="h-3 w-3" />
      {label}
    </span>
  );
}
