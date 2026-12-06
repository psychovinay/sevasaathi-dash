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
import FindWorkers from "@/pages/customer/FindWorkers";
import CustomerBookings from "@/pages/customer/CustomerBookings";
import CustomerNotifications from "@/pages/customer/CustomerNotifications";
import CustomerProfile from "@/pages/customer/CustomerProfile";
import WorkerDashboard from "@/pages/WorkerDashboard";
import WorkerBookings from "@/pages/worker/WorkerBookings";
import WorkerNotifications from "@/pages/worker/WorkerNotifications";
import WorkerProfile from "@/pages/worker/WorkerProfile";
import WorkerEarnings from "@/pages/worker/WorkerEarnings";
import WorkerAvailability from "@/pages/worker/WorkerAvailability";
import AdminOverview from "@/pages/admin/AdminOverview";
import AdminWorkers from "@/pages/admin/AdminWorkers";
import AdminAddWorker from "@/pages/admin/AdminAddWorker";
import AdminCustomers from "@/pages/admin/AdminCustomers";
import AdminBookings from "@/pages/admin/AdminBookings";
import AdminCalls from "@/pages/admin/AdminCalls";
import AdminReports from "@/pages/admin/AdminReports";
import AdminProxies from "@/pages/admin/AdminProxies";
import RegisterProxy from "@/pages/auth/RegisterProxy";
import ProxyDashboard from "@/pages/proxy/ProxyDashboard";
import ProxyWorkers from "@/pages/proxy/ProxyWorkers";
import ProxyAddWorker from "@/pages/proxy/ProxyAddWorker";
import ProxyBookings from "@/pages/proxy/ProxyBookings";
import ProxyActivity from "@/pages/proxy/ProxyActivity";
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
        <Route path="/register/proxy" element={<GuestOnly><RegisterProxy /></GuestOnly>} />
        <Route path="/admin/login" element={<GuestOnly><AdminLogin /></GuestOnly>} />
        <Route path="/auth/callback" element={<GuestOnly><Login /></GuestOnly>} />
        {/* Proxy routes */}
        <Route path="/proxy" element={<ProtectedRoute roles={["proxy"]}><ProxyDashboard /></ProtectedRoute>} />
        <Route path="/proxy/workers" element={<ProtectedRoute roles={["proxy"]}><ProxyWorkers /></ProtectedRoute>} />
        <Route path="/proxy/workers/new" element={<ProtectedRoute roles={["proxy"]}><ProxyAddWorker /></ProtectedRoute>} />
        <Route path="/proxy/bookings" element={<ProtectedRoute roles={["proxy"]}><ProxyBookings /></ProtectedRoute>} />
        <Route path="/proxy/activity" element={<ProtectedRoute roles={["proxy"]}><ProxyActivity /></ProtectedRoute>} />
        <Route path="/proxy/profile" element={<ProtectedRoute roles={["proxy"]}><CustomerProfile /></ProtectedRoute>} />
        {/* Customer routes */}
        <Route path="/customer" element={<ProtectedRoute roles={["customer"]}><CustomerDashboard /></ProtectedRoute>} />
        <Route path="/customer/find-workers" element={<ProtectedRoute roles={["customer"]}><FindWorkers /></ProtectedRoute>} />
        <Route path="/customer/bookings" element={<ProtectedRoute roles={["customer"]}><CustomerBookings /></ProtectedRoute>} />
        <Route path="/customer/notifications" element={<ProtectedRoute roles={["customer"]}><CustomerNotifications /></ProtectedRoute>} />
        <Route path="/customer/profile" element={<ProtectedRoute roles={["customer"]}><CustomerProfile /></ProtectedRoute>} />
        <Route path="/worker" element={<ProtectedRoute roles={["worker"]}><WorkerDashboard /></ProtectedRoute>} />
        <Route path="/worker/bookings" element={<ProtectedRoute roles={["worker"]}><WorkerBookings /></ProtectedRoute>} />
        <Route path="/worker/notifications" element={<ProtectedRoute roles={["worker"]}><WorkerNotifications /></ProtectedRoute>} />
        <Route path="/worker/profile" element={<ProtectedRoute roles={["worker"]}><WorkerProfile /></ProtectedRoute>} />
        <Route path="/worker/earnings" element={<ProtectedRoute roles={["worker"]}><WorkerEarnings /></ProtectedRoute>} />
        <Route path="/worker/availability" element={<ProtectedRoute roles={["worker"]}><WorkerAvailability /></ProtectedRoute>} />
        <Route path="/worker/onboarding" element={<ProtectedRoute roles={["worker"]} allowMissingWorkerProfile><WorkerOnboarding /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminOverview /></ProtectedRoute>} />
        <Route path="/admin/workers" element={<ProtectedRoute roles={["admin"]}><AdminWorkers /></ProtectedRoute>} />
        <Route path="/admin/workers/new" element={<ProtectedRoute roles={["admin"]}><AdminAddWorker /></ProtectedRoute>} />
        <Route path="/admin/proxies" element={<ProtectedRoute roles={["admin"]}><AdminProxies /></ProtectedRoute>} />
        <Route path="/admin/customers" element={<ProtectedRoute roles={["admin"]}><AdminCustomers /></ProtectedRoute>} />
        <Route path="/admin/bookings" element={<ProtectedRoute roles={["admin"]}><AdminBookings /></ProtectedRoute>} />
        <Route path="/admin/calls" element={<ProtectedRoute roles={["admin"]}><AdminCalls /></ProtectedRoute>} />
        <Route path="/admin/reports" element={<ProtectedRoute roles={["admin"]}><AdminReports /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster richColors />
    </>
  );
}
