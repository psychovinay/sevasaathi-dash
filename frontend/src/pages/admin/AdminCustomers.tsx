import { useState } from "react";
import { Search } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import SimpleSelect from "@/components/common/SimpleSelect";
import Pagination from "@/components/common/Pagination";
import { AccountBadge } from "@/components/common/StatusBadge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAdminCustomers, useUpdateCustomerStatus } from "@/hooks/useAdmin";
import { useDebounced } from "@/hooks/useDebounced";
import { formatDate, formatPhone } from "@/lib/labels";

const STATUS_OPTS = [{ value: "all", label: "All customers" }, { value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }];

export default function AdminCustomers() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search, 300);
  const { data, isPending, isError } = useAdminCustomers({ search: debounced, status, page });
  const update = useUpdateCustomerStatus();

  return (
    <DashboardLayout role="admin" topbarRight={<UserChip />}>
      <div className="space-y-6 animate-fade-up" data-testid="admin-customers">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-[26px]">Customers</h1>
          <p className="mt-1 text-sm text-slate-600">Everyone who has signed up to book services. Deactivating signs them out immediately.</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-card)]">
          <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-[1fr_200px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input className="h-11 pl-9" placeholder="Search name, email, phone or area" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} data-testid="admin-customers-search-input" />
            </div>
            <SimpleSelect value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={STATUS_OPTS} placeholder="Status" testId="admin-customers-status-filter" />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Area</TableHead>
                <TableHead>Sign-in</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-4 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((c) => (
                <TableRow key={c.id} data-testid={`customer-row-${c.id}`}>
                  <TableCell className="pl-4"><p className="font-semibold text-slate-900">{c.name}</p><p className="text-xs text-slate-500">{c.email}</p></TableCell>
                  <TableCell className="text-sm text-slate-700">{c.phone ? formatPhone(c.phone) : "—"}</TableCell>
                  <TableCell className="text-sm text-slate-700">{c.location.area || "—"}</TableCell>
                  <TableCell className="text-sm capitalize text-slate-700">{c.authProviders.join(", ")}</TableCell>
                  <TableCell className="text-sm text-slate-700">{formatDate(c.createdAt)}</TableCell>
                  <TableCell><AccountBadge active={c.isActive} testId={`customer-status-${c.id}`} /></TableCell>
                  <TableCell className="pr-4 text-right">
                    <Button
                      size="sm"
                      variant={c.isActive ? "outline" : "default"}
                      className={c.isActive ? "border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" : ""}
                      disabled={update.isPending}
                      onClick={() => update.mutate({ id: c.id, isActive: !c.isActive })}
                      data-testid={`customer-toggle-${c.id}`}
                    >
                      {c.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {isPending && <p className="p-8 text-center text-sm text-slate-500">Loading customers…</p>}
          {isError && <p className="p-8 text-center text-sm text-red-600" data-testid="admin-customers-error">Couldn't load customers. Refresh to try again.</p>}
          {data && data.items.length === 0 && <p className="p-10 text-center text-sm text-slate-500" data-testid="admin-customers-empty">No customers found.</p>}
          {data && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} testId="admin-customers-pagination" />}
        </div>
      </div>
    </DashboardLayout>
  );
}
