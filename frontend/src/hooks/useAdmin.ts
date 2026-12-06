import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminService, type CustomerFilters, type WorkerFilters } from "@/services/adminService";
import { errorMessage } from "@/lib/errors";
import type { ActivationStatus, AdminCreateWorkerInput, VerificationStatus } from "@/types/api";

const keys = {
  overview: ["admin", "overview"] as const,
  workers: (f: WorkerFilters) => ["admin", "workers", f] as const,
  worker: (id: string) => ["admin", "worker", id] as const,
  customers: (f: CustomerFilters) => ["admin", "customers", f] as const,
};

export const useAdminOverview = () => useQuery({ queryKey: keys.overview, queryFn: adminService.overview });

export const useAdminWorkers = (f: WorkerFilters) =>
  useQuery({ queryKey: keys.workers(f), queryFn: () => adminService.listWorkers(f), placeholderData: keepPreviousData });

export const useAdminWorker = (id: string | null) =>
  useQuery({ queryKey: keys.worker(id ?? ""), queryFn: () => adminService.getWorker(id as string), enabled: !!id });

export const useAdminCustomers = (f: CustomerFilters) =>
  useQuery({ queryKey: keys.customers(f), queryFn: () => adminService.listCustomers(f), placeholderData: keepPreviousData });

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
