import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import NotificationsFeed from "@/components/common/NotificationsFeed";

export default function WorkerNotifications() {
  return (
    <DashboardLayout role="worker" topbarRight={<UserChip showBell />}>
      <div className="max-w-2xl space-y-6 animate-fade-up" data-testid="worker-notifications-page">
        <div>
          <Link to="/worker" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700" data-testid="worker-notifications-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-[26px]">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">New job requests, price offers, and messages from customers.</p>
        </div>
        <NotificationsFeed />
      </div>
    </DashboardLayout>
  );
}
