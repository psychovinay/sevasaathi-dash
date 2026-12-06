import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { homeFor, loginPathFor, useMe } from "@/hooks/useAuth";
import type { Role } from "@/types/api";

export function FullPageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50" data-testid="full-page-loader">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-blue-600" /> {label}
      </div>
    </div>
  );
}

interface ProtectedRouteProps {
  roles: Role[];
  children: ReactNode;
  /** Workers without a profile are sent to onboarding unless this is the onboarding page itself. */
  allowMissingWorkerProfile?: boolean;
}

// UI gate only — the API enforces the same roles on every request.
export default function ProtectedRoute({ roles, children, allowMissingWorkerProfile = false }: ProtectedRouteProps) {
  const { data: me, isPending, isError } = useMe();
  const location = useLocation();

  if (isPending) return <FullPageLoader />;
  if (isError) return <FullPageLoader label="Can't reach the server. Retrying…" />;
  if (!me) return <Navigate to={loginPathFor(roles[0])} replace state={{ from: location.pathname }} />;
  if (!roles.includes(me.user.role)) return <Navigate to={homeFor(me)} replace />;
  if (me.user.role === "worker" && !me.workerProfile && !allowMissingWorkerProfile) return <Navigate to="/worker/onboarding" replace />;
  if (me.user.role === "worker" && me.workerProfile && allowMissingWorkerProfile) return <Navigate to="/worker" replace />;
  return <>{children}</>;
}

// For /login, /register, /admin/login: a signed-in user goes straight to their dashboard.
export function GuestOnly({ children }: { children: ReactNode }) {
  const { data: me, isPending } = useMe();
  if (isPending) return <FullPageLoader />;
  if (me) return <Navigate to={homeFor(me)} replace />;
  return <>{children}</>;
}
