import { useState } from "react";
import { CalendarX2 } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import ServiceGrid from "@/components/common/ServiceGrid";
import SectionHeader from "@/components/common/SectionHeader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useServiceCategories } from "@/hooks/useApi";
import { comingSoon } from "@/lib/comingSoon";
import { IMAGES } from "@/config/assets";
import { PLACEHOLDER_LOCATIONS, PLACEHOLDER_SERVICE_NAMES } from "@/data/placeholders";
import { useMe } from "@/hooks/useAuth";

function SearchCard() {
  const { data } = useServiceCategories();
  const services = data && data.length > 0 ? data.map((c) => c.name) : PLACEHOLDER_SERVICE_NAMES;
  const [service, setService] = useState("Plumbing");
  const { data: me } = useMe();
  const myArea = me?.user.location.area;
  const locations = myArea && !PLACEHOLDER_LOCATIONS.includes(myArea) ? [myArea, ...PLACEHOLDER_LOCATIONS] : PLACEHOLDER_LOCATIONS;
  const [location, setLocation] = useState(myArea || PLACEHOLDER_LOCATIONS[0]);

  return (
    <div className="relative z-10 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5" data-testid="customer-search-card">
      <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-slate-500">Select Service</Label>
          <Select value={service} onValueChange={(v: string) => setService(v)}>
            <SelectTrigger className="w-full bg-white data-[size=default]:h-11 text-[15px]" data-testid="customer-search-service-select">
              <SelectValue>{(v) => v as string}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {services.map((s) => <SelectItem key={s} value={s} data-testid={`service-option-${s.toLowerCase().replace(/\s+/g, "-")}`}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-slate-500">Your Location</Label>
          <Select value={location} onValueChange={(v: string) => setLocation(v)}>
            <SelectTrigger className="w-full bg-white data-[size=default]:h-11 text-[15px]" data-testid="customer-search-location-select">
              <SelectValue>{(v) => v as string}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {locations.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button className="h-11 px-7 text-[15px] font-semibold" onClick={() => comingSoon(`Searching ${service} workers in ${location}`)} data-testid="customer-search-workers-button">
          Search Workers
        </Button>
      </div>
    </div>
  );
}

export default function CustomerDashboard() {
  const { data: me } = useMe();
  const firstName = me?.user.name.split(" ")[0] ?? "";
  return (
    <DashboardLayout role="customer" topbarRight={<UserChip showBell />}>
      <div className="space-y-8 animate-fade-up" data-testid="customer-dashboard">
        <section className="relative rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6" data-testid="customer-welcome">
          <div className="flex items-start justify-between gap-4">
            <div className="pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 sm:text-[28px]" data-testid="customer-welcome-title">Welcome, {firstName}! 👋</h1>
              </div>
              <p className="mt-1 text-slate-600">Find reliable local service providers near you.</p>
            </div>
            <img src={IMAGES.house} alt="" aria-hidden="true" className="hidden h-32 w-auto mix-blend-multiply [filter:brightness(1.05)] md:block lg:h-36" />
          </div>
          <div className="mt-4"><SearchCard /></div>
        </section>

        <section data-testid="customer-popular-services">
          <SectionHeader
            title="Popular Services"
            action={<button type="button" onClick={() => comingSoon("All services")} className="text-sm font-semibold text-blue-600 hover:text-blue-700" data-testid="popular-services-view-all">View All</button>}
          />
          <ServiceGrid variant="compact" />
        </section>

        <section data-testid="customer-recent-bookings">
          <SectionHeader title="My Bookings" />
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><CalendarX2 className="h-6 w-6" /></span>
            <p className="mt-3 font-semibold text-slate-800">No bookings yet</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">Booking a worker arrives in Phase 2. Your upcoming and past bookings will show here.</p>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
