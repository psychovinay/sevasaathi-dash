import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "@/services/healthService";
import { fetchServiceCategories } from "@/services/serviceCategoryService";

export function useHealth() {
  return useQuery({ queryKey: ["health"], queryFn: fetchHealth, refetchInterval: 30_000, retry: 1 });
}

export function useServiceCategories() {
  return useQuery({ queryKey: ["service-categories"], queryFn: fetchServiceCategories, staleTime: 5 * 60_000, retry: 1 });
}
