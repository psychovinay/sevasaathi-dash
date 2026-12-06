import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authService } from "@/services/authService";
import { ApiError } from "@/lib/api";
import { beginSession } from "@/lib/session";
import type { MePayload, Role } from "@/types/api";

export const ME_KEY = ["auth", "me"] as const;

// The server is the source of truth for who is signed in. 401/403 → signed out (null).
export function useMe() {
  return useQuery<MePayload | null>({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return await authService.me();
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) return null;
        throw err;
      }
    },
    retry: false,
    staleTime: 60_000,
  });
}

export function homeFor(me: MePayload): string {
  if (me.user.role === "admin") return "/admin";
  if (me.user.role === "proxy") return "/proxy";
  if (me.user.role === "worker") return me.workerProfile ? "/worker" : "/worker/onboarding";
  return "/customer";
}

export const loginPathFor = (role?: Role) => (role === "admin" ? "/admin/login" : "/login");

// After any successful login/register: wipe the previous account's cache, then seed "me".
export function useStartSession() {
  const qc = useQueryClient();
  return (me: MePayload) => {
    beginSession();
    qc.setQueryData(ME_KEY, me);
  };
}
