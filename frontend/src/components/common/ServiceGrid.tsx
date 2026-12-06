import { useNavigate } from "react-router-dom";
import type { ServiceCategory } from "@/types/api";
import { useServiceCategories } from "@/hooks/useApi";
import { useMe } from "@/hooks/useAuth";
import ServiceTile, { ServiceTileSkeleton } from "@/components/common/ServiceTile";
import { cn } from "@/lib/utils";
import { DatabaseZap } from "lucide-react";

interface ServiceGridProps {
  variant?: "compact" | "detailed";
  className?: string;
  limit?: number;
}

// Service categories are the one live data source in Phase 1 (GET /api/service-categories).
// Loading → skeletons; failure → a clear inline message, never a blank page.
export default function ServiceGrid({ variant = "compact", className, limit }: ServiceGridProps) {
  const { data, isPending, isError } = useServiceCategories();
  const { data: me } = useMe();
  const navigate = useNavigate();
  const grid = cn(
    "grid gap-3 sm:gap-4",
    variant === "compact" ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    className,
  );

  if (isPending) {
    return (
      <div className={grid}>
        {Array.from({ length: 6 }).map((_, i) => <ServiceTileSkeleton key={i} variant={variant} />)}
      </div>
    );
  }

  if (isError || !data || data.length === 0) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 text-sm text-slate-600" data-testid="service-grid-unavailable">
        <DatabaseZap className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
        <div>
          <p className="font-semibold text-slate-800">Service categories are unavailable right now</p>
          <p className="mt-0.5">They load from the database. Check the MongoDB connection and refresh.</p>
        </div>
      </div>
    );
  }

  const items: ServiceCategory[] = limit ? data.slice(0, limit) : data;
  const area = me?.user.location.area ?? "";
  return (
    <div className={grid} data-testid="service-grid">
      {items.map((c) => (
        <ServiceTile
          key={c.id}
          category={c}
          variant={variant}
          onClick={() => navigate(`/customer/find-workers?category=${encodeURIComponent(c.slug)}${area ? `&area=${encodeURIComponent(area)}` : ""}`)}
        />
      ))}
    </div>
  );
}
