import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { ProxyActivityLog } from "@/types/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, ShieldCheck, FileText } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";

export default function ProxyActivity() {
  const { data: activities = [], isLoading } = useQuery<ProxyActivityLog[]>({
    queryKey: ["proxy", "activity"],
    queryFn: async () => {
      const res = await apiGet<{ success: boolean; data: ProxyActivityLog[] }>("/proxy/activity");
      return res.data || [];
    },
  });

  return (
    <DashboardLayout role="proxy" topbarRight={<UserChip showBell />}>
      <div className="space-y-6 max-w-4xl" data-testid="proxy-activity-page">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Proxy Activity Audit Trail</h1>
          <p className="text-sm text-slate-600">
            Immutable log of all actions, consent recordings, availability changes, and job decisions.
          </p>
        </div>

        {isLoading ? (
          <div className="text-center py-10 text-slate-500 text-sm">Loading activity logs...</div>
        ) : activities.length === 0 ? (
          <Card className="p-10 text-center border-dashed">
            <Clock className="mx-auto h-12 w-12 text-slate-400 mb-3" />
            <h3 className="font-semibold text-slate-900 text-base">No activity recorded yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Your actions managing worker profiles and bookings will be automatically audited here.
            </p>
          </Card>
        ) : (
          <Card className="border-slate-200">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-blue-600" />
                Verified Representation Trail
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {activities.map((act) => (
                <div key={act.id} className="p-4 flex items-start gap-3">
                  <span className="p-2 rounded-lg bg-blue-50 text-blue-600 shrink-0 mt-0.5">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm capitalize text-slate-900">
                        {act.action.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(act.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{act.details}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
