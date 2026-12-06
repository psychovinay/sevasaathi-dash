import { apiGet } from "@/lib/api";
import type { ApiSuccess, HealthStatus } from "@/types/api";

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await apiGet<ApiSuccess<HealthStatus>>("/health");
  return res.data;
}
