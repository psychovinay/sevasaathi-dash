import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import NotificationsFeed from "@/components/common/NotificationsFeed";

export default function CustomerNotifications() {
  return (
    <DashboardLayout role="customer" topbarRight={<UserChip showBell />}>
      <div className="max-w-2xl space-y-6 animate-fade-up" data-testid="customer-notifications-page">
        <div>
          <Link to="/customer" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700" data-testid="customer-notifications-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-[26px]">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">Updates on your bookings and new messages from workers.</p>
        </div>
        <NotificationsFeed />
      </div>
    </DashboardLayout>
  );
}
