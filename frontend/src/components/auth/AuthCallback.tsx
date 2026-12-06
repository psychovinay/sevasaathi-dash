import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { authService } from "@/services/authService";
import { homeFor, useStartSession } from "@/hooks/useAuth";
import { errorMessage } from "@/lib/errors";
import { FullPageLoader } from "@/components/auth/ProtectedRoute";
import { GOOGLE_ROLE_KEY } from "@/components/auth/GoogleButton";

// Rendered (from App, during render) whenever the URL hash carries `session_id` from the
// Emergent Google redirect. Exchanges it once with our backend, which sets the session cookie.
export default function AuthCallback() {
  const processed = useRef(false);
  const navigate = useNavigate();
  const startSession = useStartSession();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;
    const match = window.location.hash.match(/session_id=([^&]+)/);
    const sessionId = match ? decodeURIComponent(match[1]) : "";
    const role = sessionStorage.getItem(GOOGLE_ROLE_KEY) === "worker" ? "worker" : "customer";
    if (!sessionId) {
      setError("Missing sign-in details. Please try again.");
      return;
    }
    authService
      .google(sessionId, role)
      .then((me) => {
        sessionStorage.removeItem(GOOGLE_ROLE_KEY);
        window.history.replaceState(null, "", window.location.pathname);
        startSession(me);
        navigate(homeFor(me), { replace: true });
      })
      .catch((err) => {
        window.history.replaceState(null, "", window.location.pathname);
        setError(errorMessage(err, "Google sign-in failed. Please try again."));
      });
  }, [navigate, startSession]);

  if (!error) return <FullPageLoader label="Signing you in…" />;
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6" data-testid="auth-callback-error">
      <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-[var(--shadow-card)]">
        <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
        <p className="mt-3 font-semibold text-slate-900">Couldn't sign you in</p>
        <p className="mt-1 text-sm text-slate-600">{error}</p>
        <Link to="/login" className="mt-5 inline-flex h-10 items-center rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700" data-testid="auth-callback-back-link">Back to login</Link>
      </div>
    </div>
  );
}
