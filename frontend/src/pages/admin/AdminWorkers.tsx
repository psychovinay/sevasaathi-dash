import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MoreHorizontal, PhoneCall, Search, Smartphone, UserPlus, ShieldCheck, ShieldX, Power, PowerOff, Eye, Users } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import SimpleSelect from "@/components/common/SimpleSelect";
import Pagination from "@/components/common/Pagination";
import { ActivationBadge, VerificationBadge } from "@/components/common/StatusBadge";
import WorkerDetailSheet from "@/components/admin/WorkerDetailSheet";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAdminWorkers, useUpdateWorkerStatus } from "@/hooks/useAdmin";
import { useDebounced } from "@/hooks/useDebounced";
import { formatPhone, useCategoryName } from "@/lib/labels";
import type { WorkerProfile } from "@/types/api";

const CHANNEL_OPTS = [
  { value: "all", label: "All channels" },
  { value: "smartphone", label: "Smartphone" },
  { value: "basic_phone", label: "Basic phone (IVR)" },
  { value: "proxy_managed", label: "Proxy Managed" },
];
const VERIFY_OPTS = [{ value: "all", label: "All verification" }, { value: "pending", label: "Pending" }, { value: "verified", label: "Verified" }, { value: "rejected", label: "Rejected" }];
const ACTIVE_OPTS = [{ value: "all", label: "All activation" }, { value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }];

function RowActions({ w, onView }: { w: WorkerProfile; onView: () => void }) {
  const update = useUpdateWorkerStatus();
  const set = (body: Parameters<typeof update.mutate>[0]) => update.mutate(body);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Actions for ${w.fullName}`} data-testid={`worker-actions-${w.id}`}>
        <MoreHorizontal className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={onView} data-testid={`worker-action-view-${w.id}`}><Eye className="h-4 w-4" /> View profile</DropdownMenuItem>
        <DropdownMenuSeparator />
        {w.verificationStatus !== "verified" && (
          <DropdownMenuItem onClick={() => set({ id: w.id, verificationStatus: "verified", activationStatus: "active" })} data-testid={`worker-action-verify-activate-${w.id}`}><ShieldCheck className="h-4 w-4" /> Verify & activate</DropdownMenuItem>
        )}
        {w.verificationStatus !== "verified" && (
          <DropdownMenuItem onClick={() => set({ id: w.id, verificationStatus: "verified" })} data-testid={`worker-action-verify-${w.id}`}><ShieldCheck className="h-4 w-4" /> Verify only</DropdownMenuItem>
        )}
        {w.verificationStatus === "verified" && w.activationStatus === "inactive" && (
          <DropdownMenuItem onClick={() => set({ id: w.id, activationStatus: "active" })} data-testid={`worker-action-activate-${w.id}`}><Power className="h-4 w-4" /> Activate</DropdownMenuItem>
        )}
        {w.activationStatus === "active" && (
          <DropdownMenuItem onClick={() => set({ id: w.id, activationStatus: "inactive" })} data-testid={`worker-action-deactivate-${w.id}`}><PowerOff className="h-4 w-4" /> Deactivate</DropdownMenuItem>
        )}
        {w.verificationStatus !== "rejected" && (
          <DropdownMenuItem variant="destructive" onClick={() => set({ id: w.id, verificationStatus: "rejected" })} data-testid={`worker-action-reject-${w.id}`}><ShieldX className="h-4 w-4" /> Reject</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function AdminWorkers() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const debounced = useDebounced(search, 300);
  const [viewId, setViewId] = useState<string | null>(null);
  const filters = {
    search: debounced,
    channel: params.get("channel") ?? "all",
    verification: params.get("verification") ?? "all",
    activation: params.get("activation") ?? "all",
    page: Number(params.get("page") ?? 1),
  };
  const { data, isPending, isError } = useAdminWorkers(filters);
  const categoryName = useCategoryName();

  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v === "all" || v === "") next.delete(k);
    else next.set(k, v);
    if (k !== "page") next.delete("page");
    setParams(next, { replace: true });
  };

  return (
    <DashboardLayout role="admin" topbarRight={<UserChip />}>
      <div className="space-y-6 animate-fade-up" data-testid="admin-workers">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-[26px]">Workers</h1>
            <p className="mt-1 text-sm text-slate-600">Verify, activate and manage every worker profile.</p>
          </div>
          <Link to="/admin/workers/new" className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700" data-testid="admin-workers-add-button"><UserPlus className="h-4 w-4" /> Add Worker</Link>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-card)]">
          <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-[1fr_180px_180px_180px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input className="h-11 pl-9" placeholder="Search name, phone, area or skill" value={search} onChange={(e) => { setSearch(e.target.value); setParam("page", ""); }} data-testid="admin-workers-search-input" />
            </div>
            <SimpleSelect value={filters.channel} onChange={(v) => setParam("channel", v)} options={CHANNEL_OPTS} placeholder="Channel" testId="admin-workers-channel-filter" />
            <SimpleSelect value={filters.verification} onChange={(v) => setParam("verification", v)} options={VERIFY_OPTS} placeholder="Verification" testId="admin-workers-verification-filter" />
            <SimpleSelect value={filters.activation} onChange={(v) => setParam("activation", v)} options={ACTIVE_OPTS} placeholder="Activation" testId="admin-workers-activation-filter" />
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Worker</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((w) => (
                <TableRow key={w.id} data-testid={`worker-row-${w.id}`}>
                  <TableCell className="pl-4">
                    <button type="button" className="text-left" onClick={() => setViewId(w.id)} data-testid={`worker-row-name-${w.id}`}>
                      <p className="font-semibold text-slate-900 hover:text-blue-700">{w.fullName}</p>
                      <p className="text-xs text-slate-500">{formatPhone(w.phone)}</p>
                    </button>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
                      {w.channel === "basic_phone" ? (
                        <><PhoneCall className="h-4 w-4 text-blue-600" /> Basic (IVR)</>
                      ) : w.channel === "proxy_managed" ? (
                        <span className="inline-flex items-center gap-1 text-purple-700 font-medium text-xs bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                          Proxy Managed
                        </span>
                      ) : (
                        <><Smartphone className="h-4 w-4 text-blue-600" /> Smartphone</>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">{categoryName(w.serviceCategory)}<span className="block text-xs text-slate-500">{w.experienceYears} yrs exp.</span></TableCell>
                  <TableCell className="text-sm text-slate-700">{w.location.area}</TableCell>
                  <TableCell><div className="flex flex-wrap gap-1.5"><VerificationBadge status={w.verificationStatus} testId={`worker-verification-${w.id}`} /><ActivationBadge status={w.activationStatus} testId={`worker-activation-${w.id}`} /></div></TableCell>
                  <TableCell className="pr-4"><RowActions w={w} onView={() => setViewId(w.id)} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {isPending && <p className="p-8 text-center text-sm text-slate-500">Loading workers…</p>}
          {isError && <p className="p-8 text-center text-sm text-red-600" data-testid="admin-workers-error">Couldn't load workers. Refresh to try again.</p>}
          {data && data.items.length === 0 && <p className="p-10 text-center text-sm text-slate-500" data-testid="admin-workers-empty">No workers match these filters.</p>}
          {data && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={(p) => setParam("page", String(p))} testId="admin-workers-pagination" />}
        </div>
      </div>
      <WorkerDetailSheet id={viewId} onClose={() => setViewId(null)} />
    </DashboardLayout>
  );
}
