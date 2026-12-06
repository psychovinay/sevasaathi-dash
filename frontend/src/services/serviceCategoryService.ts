import { apiGet } from "@/lib/api";
import type { ApiSuccess, ServiceCategory } from "@/types/api";

export async function fetchServiceCategories(): Promise<ServiceCategory[]> {
  const res = await apiGet<ApiSuccess<ServiceCategory[]>>("/service-categories");
  return res.data;
}
