import { useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import SimpleSelect from "@/components/common/SimpleSelect";
import Pagination from "@/components/common/Pagination";
import { BookingStatusBadge } from "@/components/common/StatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAdminBookings } from "@/hooks/useAdmin";
import { useCategoryName, formatDate } from "@/lib/labels";

const STATUS_OPTS = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "negotiating", label: "Negotiating" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Declined" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function AdminBookings() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "all";
  const page = Number(params.get("page") ?? 1);
  const { data, isPending, isError } = useAdminBookings({ status, page });
  const categoryName = useCategoryName();

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value === "all" || value === "") next.delete(key);
    else next.set(key, value);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  };

  return (
    <DashboardLayout role="admin" topbarRight={<UserChip />}>
      <div className="space-y-6 animate-fade-up" data-testid="admin-bookings">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-[26px]">Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">Every booking on the platform, newest first.</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-card)]">
          <div className="border-b border-slate-100 p-4 md:w-56">
            <SimpleSelect value={status} onChange={(v) => setParam("status", v)} options={STATUS_OPTS} placeholder="Status" testId="admin-bookings-status-filter" />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Service</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Worker</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-4">Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((b) => (
                <TableRow key={b.id} data-testid={`admin-booking-row-${b.id}`}>
                  <TableCell className="pl-4 font-medium text-slate-900">{categoryName(b.serviceCategory)}</TableCell>
                  <TableCell className="text-sm text-slate-700">{b.customer?.name ?? "—"}</TableCell>
                  <TableCell className="text-sm text-slate-700">{b.worker?.fullName ?? "—"}</TableCell>
                  <TableCell className="text-sm text-slate-700">{b.offeredPrice != null ? `₹${b.offeredPrice}` : "—"}</TableCell>
                  <TableCell>
                    <BookingStatusBadge status={b.status} testId={`admin-booking-${b.id}-status`} />
                  </TableCell>
                  <TableCell className="pr-4 text-xs text-slate-500">{formatDate(b.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {isPending && <p className="p-8 text-center text-sm text-slate-500">Loading bookings…</p>}
          {isError && (
            <p className="p-8 text-center text-sm text-red-600" data-testid="admin-bookings-error">
              Couldn't load bookings. Refresh to try again.
            </p>
          )}
          {data && data.items.length === 0 && (
            <p className="p-10 text-center text-sm text-slate-500" data-testid="admin-bookings-empty">
              No bookings match these filters.
            </p>
          )}
          {data && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={(p) => setParam("page", String(p))} testId="admin-bookings-pagination" />}
        </div>
      </div>
    </DashboardLayout>
  );
}
