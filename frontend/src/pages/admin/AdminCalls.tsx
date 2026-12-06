import { useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import Pagination from "@/components/common/Pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAdminCalls } from "@/hooks/useAdmin";
import { formatDate, formatPhone } from "@/lib/labels";

const STATUS_TONE: Record<string, string> = {
  completed: "text-emerald-700 bg-emerald-50",
  failed: "text-red-700 bg-red-50",
  busy: "text-amber-700 bg-amber-50",
  "no-answer": "text-amber-700 bg-amber-50",
  queued: "text-blue-700 bg-blue-50",
  initiated: "text-blue-700 bg-blue-50",
  ringing: "text-blue-700 bg-blue-50",
  "in-progress": "text-indigo-700 bg-indigo-50",
  unknown: "text-slate-600 bg-slate-100",
};

export default function AdminCalls() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page") ?? 1);
  const { data, isPending, isError } = useAdminCalls({ page });

  return (
    <DashboardLayout role="admin" topbarRight={<UserChip />}>
      <div className="space-y-6 animate-fade-up" data-testid="admin-calls">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-[26px]">IVR Call Logs</h1>
          <p className="mt-1 text-sm text-slate-600">Every Twilio call — outbound job offers and inbound registration assistance.</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-card)]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Direction</TableHead>
                <TableHead>Purpose</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Digits</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Failure reason</TableHead>
                <TableHead className="pr-4">Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((c) => (
                <TableRow key={c.id} data-testid={`call-row-${c.id}`}>
                  <TableCell className="pl-4 capitalize">{c.direction}</TableCell>
                  <TableCell className="capitalize">{c.purpose.replace("_", " ")}</TableCell>
                  <TableCell>{c.toPhone || c.fromPhone ? formatPhone(c.toPhone || c.fromPhone) : "—"}</TableCell>
                  <TableCell>
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_TONE[c.status] ?? "bg-slate-100 text-slate-600"}`}>{c.status}</span>
                  </TableCell>
                  <TableCell>{c.digits || "—"}</TableCell>
                  <TableCell>{c.durationSeconds != null ? `${c.durationSeconds}s` : "—"}</TableCell>
                  <TableCell className="max-w-[180px] truncate text-xs text-slate-500">{c.failureReason || "—"}</TableCell>
                  <TableCell className="pr-4 text-xs text-slate-500">{formatDate(c.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {isPending && <p className="p-8 text-center text-sm text-slate-500">Loading call logs…</p>}
          {isError && (
            <p className="p-8 text-center text-sm text-red-600" data-testid="admin-calls-error">
              Couldn't load call logs. Refresh to try again.
            </p>
          )}
          {data && data.items.length === 0 && (
            <p className="p-10 text-center text-sm text-slate-500" data-testid="admin-calls-empty">
              No calls yet — IVR calls will appear here once a basic-phone worker is booked.
            </p>
          )}
          {data && <Pagination page={data.page} limit={data.limit} total={data.total} onPage={(p) => setParams({ page: String(p) })} testId="admin-calls-pagination" />}
        </div>
      </div>
    </DashboardLayout>
  );
}
