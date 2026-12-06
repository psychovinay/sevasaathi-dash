import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, MapPin, PhoneCall, Smartphone } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import { Button } from "@/components/ui/button";
import BookWorkerDialog from "@/components/customer/BookWorkerDialog";
import { useWorkerSearch } from "@/hooks/useBookings";
import { useCategoryName, formatPhone } from "@/lib/labels";
import type { WorkerProfile } from "@/types/api";

function WorkerResultCard({ worker, onBook }: { worker: WorkerProfile; onBook: () => void }) {
  const categoryName = useCategoryName();
  return (
    <article
      className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center"
      data-testid={`worker-result-${worker.id}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold text-slate-900">{worker.fullName}</h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {worker.channel === "basic_phone" ? (
              <>
                <PhoneCall className="h-3 w-3" /> Call only
              </>
            ) : (
              <>
                <Smartphone className="h-3 w-3" /> App booking
              </>
            )}
          </span>
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="h-4 w-4 text-slate-400" /> {worker.location.area}
          {worker.location.city ? `, ${worker.location.city}` : ""}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          {categoryName(worker.serviceCategory)} · {worker.experienceYears} yrs experience · {worker.preferredLanguage}
        </p>
        {worker.skills.length > 0 && <p className="mt-1 text-xs text-slate-500">{worker.skills.join(", ")}</p>}
      </div>
      <div className="shrink-0">
        {worker.channel === "basic_phone" ? (
          <a
            href={`tel:${worker.phone}`}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-blue-600 px-5 text-sm font-semibold text-blue-600 hover:bg-blue-50"
            data-testid={`worker-result-${worker.id}-call`}
          >
            <PhoneCall className="h-4 w-4" /> {formatPhone(worker.phone)}
          </a>
        ) : (
          <Button className="h-10 px-6" onClick={onBook} data-testid={`worker-result-${worker.id}-book`}>
            Book Now
          </Button>
        )}
      </div>
    </article>
  );
}

export default function FindWorkers() {
  const [params] = useSearchParams();
  const category = params.get("category") ?? "";
  const area = params.get("area") ?? "";
  const { data, isPending, isError } = useWorkerSearch({ serviceCategory: category, area });
  const categoryName = useCategoryName();
  const [bookingTarget, setBookingTarget] = useState<WorkerProfile | null>(null);

  return (
    <DashboardLayout role="customer" topbarRight={<UserChip showBell />}>
      <div className="space-y-6 animate-fade-up" data-testid="find-workers-page">
        <div>
          <Link to="/customer" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700" data-testid="find-workers-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-[26px]">
            {categoryName(category)} workers{area ? ` in ${area}` : ""}
          </h1>
          <p className="mt-1 text-sm text-slate-600">Verified and active workers you can book or call directly.</p>
        </div>

        {isPending && <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Searching workers…</p>}
        {isError && (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-600" data-testid="find-workers-error">
            Couldn't load workers. Refresh to try again.
          </p>
        )}
        {data && data.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center" data-testid="find-workers-empty">
            <p className="font-semibold text-slate-800">No workers found</p>
            <p className="mt-1 text-sm text-slate-500">Try a different service or location.</p>
          </div>
        )}
        <div className="space-y-3" data-testid="find-workers-results">
          {data?.map((w) => <WorkerResultCard key={w.id} worker={w} onBook={() => setBookingTarget(w)} />)}
        </div>
      </div>
      {bookingTarget && (
        <BookWorkerDialog worker={bookingTarget} area={area} open={!!bookingTarget} onOpenChange={(o) => !o && setBookingTarget(null)} />
      )}
    </DashboardLayout>
  );
}
