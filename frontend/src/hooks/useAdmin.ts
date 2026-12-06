import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminService, type AdminBookingFilters, type CallFilters, type CustomerFilters, type WorkerFilters } from "@/services/adminService";
import { errorMessage } from "@/lib/errors";
import type { ActivationStatus, AdminCreateWorkerInput, VerificationStatus } from "@/types/api";

const keys = {
  overview: ["admin", "overview"] as const,
  workers: (f: WorkerFilters) => ["admin", "workers", f] as const,
  worker: (id: string) => ["admin", "worker", id] as const,
  customers: (f: CustomerFilters) => ["admin", "customers", f] as const,
  calls: (f: CallFilters) => ["admin", "calls", f] as const,
  bookings: (f: AdminBookingFilters) => ["admin", "bookings", f] as const,
  reports: ["admin", "reports"] as const,
};

export const useAdminOverview = () => useQuery({ queryKey: keys.overview, queryFn: adminService.overview });

export const useAdminWorkers = (f: WorkerFilters) =>
  useQuery({ queryKey: keys.workers(f), queryFn: () => adminService.listWorkers(f), placeholderData: keepPreviousData });

export const useAdminWorker = (id: string | null) =>
  useQuery({ queryKey: keys.worker(id ?? ""), queryFn: () => adminService.getWorker(id as string), enabled: !!id });

export const useAdminCustomers = (f: CustomerFilters) =>
  useQuery({ queryKey: keys.customers(f), queryFn: () => adminService.listCustomers(f), placeholderData: keepPreviousData });

export const useAdminCalls = (f: CallFilters) =>
  useQuery({ queryKey: keys.calls(f), queryFn: () => adminService.listCalls(f), placeholderData: keepPreviousData });

export const useAdminBookings = (f: AdminBookingFilters) =>
  useQuery({ queryKey: keys.bookings(f), queryFn: () => adminService.listBookings(f), placeholderData: keepPreviousData });

export const useAdminReports = () => useQuery({ queryKey: keys.reports, queryFn: adminService.reports });

// Every admin write refreshes all admin lists + overview counts.
function useInvalidateAdmin() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["admin"] });
}

export function useCreateWorker() {
  const invalidate = useInvalidateAdmin();
  return useMutation({ mutationFn: (body: AdminCreateWorkerInput) => adminService.createWorker(body), onSuccess: invalidate });
}

export function useUpdateWorkerStatus() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; verificationStatus?: VerificationStatus; activationStatus?: ActivationStatus }) =>
      adminService.updateWorkerStatus(id, body),
    onSuccess: (w) => {
      toast.success(`${w.fullName} updated`, { description: `${w.verificationStatus} · ${w.activationStatus}` });
      invalidate();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useUpdateCustomerStatus() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => adminService.updateCustomerStatus(id, isActive),
    onSuccess: (c) => {
      toast.success(`${c.name} ${c.isActive ? "activated" : "deactivated"}`);
      invalidate();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}
