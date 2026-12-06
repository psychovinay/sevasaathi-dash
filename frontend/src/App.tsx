import { Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import ProtectedRoute, { GuestOnly } from "@/components/auth/ProtectedRoute";
import AuthCallback from "@/components/auth/AuthCallback";
import Landing from "@/pages/Landing";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import AdminLogin from "@/pages/auth/AdminLogin";
import WorkerOnboarding from "@/pages/auth/WorkerOnboarding";
import CustomerDashboard from "@/pages/CustomerDashboard";
import WorkerDashboard from "@/pages/WorkerDashboard";
import AdminOverview from "@/pages/admin/AdminOverview";
import AdminWorkers from "@/pages/admin/AdminWorkers";
import AdminAddWorker from "@/pages/admin/AdminAddWorker";
import AdminCustomers from "@/pages/admin/AdminCustomers";
import NotFound from "@/pages/NotFound";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  const location = useLocation();
  // Google sign-in returns with #session_id=… — detect during render, before any route mounts.
  if (location.hash.includes("session_id=")) {
    return (
      <>
        <AuthCallback />
        <Toaster richColors />
      </>
    );
  }
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="/admin/login" element={<GuestOnly><AdminLogin /></GuestOnly>} />
        <Route path="/auth/callback" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/customer" element={<ProtectedRoute roles={["customer"]}><CustomerDashboard /></ProtectedRoute>} />
        <Route path="/worker" element={<ProtectedRoute roles={["worker"]}><WorkerDashboard /></ProtectedRoute>} />
        <Route path="/worker/onboarding" element={<ProtectedRoute roles={["worker"]} allowMissingWorkerProfile><WorkerOnboarding /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminOverview /></ProtectedRoute>} />
        <Route path="/admin/workers" element={<ProtectedRoute roles={["admin"]}><AdminWorkers /></ProtectedRoute>} />
        <Route path="/admin/workers/new" element={<ProtectedRoute roles={["admin"]}><AdminAddWorker /></ProtectedRoute>} />
        <Route path="/admin/customers" element={<ProtectedRoute roles={["admin"]}><AdminCustomers /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster richColors />
    </>
  );
}
