import type { ServiceCategory } from "@/types/api";
import ServiceIcon from "@/components/common/ServiceIcon";
import { cn } from "@/lib/utils";

interface ServiceTileProps {
  category: ServiceCategory;
  onClick?: () => void;
  variant?: "compact" | "detailed";
}

export default function ServiceTile({ category, onClick, variant = "compact" }: ServiceTileProps) {
  const detailed = variant === "detailed";
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={`service-tile-${category.slug}`}
      className={cn(
        "group flex rounded-2xl border border-slate-200/80 bg-white text-left shadow-[var(--shadow-card)] transition-[box-shadow,transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[var(--shadow-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        detailed ? "flex-col items-start gap-4 p-5" : "flex-col items-center gap-3 px-3 py-5 text-center",
      )}
    >
      <ServiceIcon icon={category.icon} color={category.color} size={detailed ? "md" : "lg"} />
      <div>
        <p className="text-sm font-semibold text-slate-900 sm:text-[15px]">{category.name}</p>
        {detailed && <p className="mt-1 text-sm leading-relaxed text-slate-500">{category.description}</p>}
      </div>
    </button>
  );
}

export function ServiceTileSkeleton({ variant = "compact" }: { variant?: "compact" | "detailed" }) {
  return (
    <div className={cn("animate-pulse rounded-2xl border border-slate-200/80 bg-white", variant === "detailed" ? "h-40" : "h-32")} data-testid="service-tile-skeleton">
      <div className={cn("rounded-xl bg-slate-100", variant === "detailed" ? "m-5 h-11 w-11" : "mx-auto mt-5 h-14 w-14")} />
    </div>
  );
}
