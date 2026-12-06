import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, MapPin, PhoneCall, Smartphone, Users, Navigation, Compass, AlertCircle } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import BookWorkerDialog from "@/components/customer/BookWorkerDialog";
import WorkerAvatar from "@/components/common/WorkerAvatar";
import RatingStars from "@/components/common/RatingStars";
import { useWorkerSearch } from "@/hooks/useBookings";
import { useCategoryName, formatPhone } from "@/lib/labels";
import type { WorkerProfile } from "@/types/api";
import { getBrowserLocation } from "@/lib/location";
import { toast } from "sonner";

function WorkerResultCard({ worker, onBook }: { worker: WorkerProfile; onBook: () => void }) {
  const categoryName = useCategoryName();
  return (
    <article
      className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center"
      data-testid={`worker-result-${worker.id}`}
    >
      <WorkerAvatar picture={worker.picture} name={worker.fullName} size="lg" testId={`worker-result-${worker.id}-avatar`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold text-slate-900">{worker.fullName}</h3>
          
          {/* Distance Indicator */}
          {worker.distanceKm !== undefined && worker.distanceKm !== null && (
            <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-semibold">
              <Navigation className="h-3 w-3 mr-1 text-blue-600" />
              {worker.distanceKm} KM away
            </Badge>
          )}

          {!!worker.ratingCount && (
            <span className="inline-flex items-center gap-1" data-testid={`worker-result-${worker.id}-rating`}>
              <RatingStars value={Math.round(worker.ratingAvg ?? 0)} size={13} />
              <span className="text-xs font-medium text-slate-500">{worker.ratingAvg} ({worker.ratingCount})</span>
            </span>
          )}

          {/* Channel and Proxy Badges */}
          {worker.channel === "proxy_managed" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-[11px] font-medium text-purple-700">
              <Users className="h-3 w-3 text-purple-600" /> Proxy Representative Managed
            </span>
          ) : worker.channel === "basic_phone" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              <PhoneCall className="h-3 w-3" /> Voice / Phone Call
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              <Smartphone className="h-3 w-3" /> Smartphone App
            </span>
          )}

          {worker.channel === "smartphone" && (
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${worker.isOnline ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`} data-testid={`worker-result-${worker.id}-online`}>
              <span className={`h-1.5 w-1.5 rounded-full ${worker.isOnline ? "bg-emerald-500" : "bg-slate-400"}`} /> {worker.isOnline ? "Online now" : "Offline"}
            </span>
          )}
        </div>

        {/* Representative attribution for proxy workers */}
        {worker.proxy && (
          <div className="mt-1 text-xs text-purple-800 bg-purple-50/50 px-2 py-1 rounded inline-block">
            Represented by: <strong>{worker.proxy.proxyName}</strong> ({worker.proxy.relationship})
          </div>
        )}

        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="h-4 w-4 text-slate-400" /> {worker.location.area}
          {worker.location.city ? `, ${worker.location.city}` : ""}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          {categoryName(worker.serviceCategory)} · {worker.experienceYears} yrs experience · {worker.preferredLanguage}
        </p>
        {worker.skills.length > 0 && <p className="mt-1 text-xs text-slate-500">{worker.skills.join(", ")}</p>}
      </div>
      <div className="shrink-0 flex flex-col items-end gap-1.5">
        <Button className="h-10 px-6 bg-blue-600 hover:bg-blue-700 text-white" onClick={onBook} data-testid={`worker-result-${worker.id}-book`}>
          Book Now
        </Button>
        {worker.channel === "basic_phone" && (
          <a href={`tel:${worker.phone}`} className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600" data-testid={`worker-result-${worker.id}-call`}>
            <PhoneCall className="h-3 w-3" /> or call {formatPhone(worker.phone)}
          </a>
        )}
      </div>
    </article>
  );
}

export default function FindWorkers() {
  const [params] = useSearchParams();
  const category = params.get("category") ?? "";
  const initialArea = params.get("area") ?? "Kalyan West";

  const [areaInput, setAreaInput] = useState(initialArea);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [expandRadius, setExpandRadius] = useState<boolean>(false);
  const [locating, setLocating] = useState<boolean>(false);

  const { data, isPending, isError, refetch } = useWorkerSearch({
    serviceCategory: category,
    area: areaInput,
    lat: gpsCoords?.lat,
    lng: gpsCoords?.lng,
    radius: radiusKm,
    expandRadius,
  });

  const categoryName = useCategoryName();
  const [bookingTarget, setBookingTarget] = useState<WorkerProfile | null>(null);

  const handleUseGps = async () => {
    setLocating(true);
    try {
      const pos = await getBrowserLocation();
      if (pos) {
        setGpsCoords({ lat: pos.latitude, lng: pos.longitude });
        toast.success("Current GPS Location detected! Calculating accurate 25 KM radius.");
      } else {
        toast.info("Browser location unavailable; relying on locality geocoding.");
      }
    } finally {
      setLocating(false);
    }
  };

  return (
    <DashboardLayout role="customer" topbarRight={<UserChip showBell />}>
      <div className="space-y-6 animate-fade-up" data-testid="find-workers-page">
        <div>
          <Link to="/customer" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700" data-testid="find-workers-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
          <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 sm:text-[26px]">
                {category ? `${categoryName(category)} workers` : "All workers"}{areaInput ? ` near ${areaInput}` : ""}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Discover nearby verified independent & proxy-managed workers (default 25 KM radius).
              </p>
            </div>

            {/* GPS Detection Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleUseGps}
              disabled={locating}
              className="gap-2 text-xs border-blue-200 text-blue-700 bg-blue-50/50 hover:bg-blue-100"
              data-testid="use-gps-button"
            >
              <Compass className="h-4 w-4 text-blue-600" />
              {locating ? "Locating..." : gpsCoords ? "GPS Active (Precise)" : "Use Current GPS"}
            </Button>
          </div>
        </div>

        {/* Location & Radius Control Bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-slate-700 flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-blue-600" />
              Search Location:
            </span>
            <input
              type="text"
              value={areaInput}
              onChange={(e) => setAreaInput(e.target.value)}
              placeholder="Locality (e.g. Kalyan, Dombivli, Thane)"
              className="border border-slate-300 rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-blue-500"
              data-testid="location-input-field"
            />
            <Button size="xs" variant="secondary" onClick={() => refetch()} className="text-xs">
              Apply
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-slate-600">
              <span>Radius:</span>
              <span className="font-bold text-slate-900">{expandRadius ? "Expanded (100 KM)" : `${radiusKm} KM`}</span>
            </div>

            <Button
              size="xs"
              variant={expandRadius ? "default" : "outline"}
              className={`text-xs ${expandRadius ? "bg-blue-600 text-white" : ""}`}
              onClick={() => setExpandRadius(!expandRadius)}
              data-testid="expand-radius-toggle"
            >
              {expandRadius ? "Reset to 25 KM" : "Expand Radius"}
            </Button>
          </div>
        </div>

        {isPending && <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Searching workers…</p>}
        {isError && (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-600" data-testid="find-workers-error">
            Couldn't load workers. Refresh to try again.
          </p>
        )}
        {data && data.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center" data-testid="find-workers-empty">
            <AlertCircle className="mx-auto h-10 w-10 text-slate-400 mb-2" />
            <p className="font-semibold text-slate-800">No workers found within 25 KM</p>
            <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">
              There are no workers matching this service category within 25 KM of your location.
            </p>
            <Button
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white text-xs"
              onClick={() => setExpandRadius(true)}
            >
              Expand Search Radius
            </Button>
          </div>
        )}
        <div className="space-y-3" data-testid="find-workers-results">
          {data?.map((w) => <WorkerResultCard key={w.id} worker={w} onBook={() => setBookingTarget(w)} />)}
        </div>
      </div>
      {bookingTarget && (
        <BookWorkerDialog worker={bookingTarget} area={areaInput} open={!!bookingTarget} onOpenChange={(o) => !o && setBookingTarget(null)} />
      )}
    </DashboardLayout>
  );
}
