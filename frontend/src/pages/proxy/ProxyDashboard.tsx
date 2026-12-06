import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiGet } from "@/lib/api";
import type { WorkerProfile, Booking, ProxyActivityLog } from "@/types/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, UserPlus, Inbox, Clock, ShieldCheck, ArrowRight, CheckCircle2, AlertCircle, Phone, Calendar } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";

export default function ProxyDashboard() {
  const { data: workers = [], isLoading: loadingWorkers } = useQuery<WorkerProfile[]>({
    queryKey: ["proxy", "workers"],
    queryFn: async () => {
      const res = await apiGet<{ success: boolean; data: WorkerProfile[] }>("/proxy/workers");
      return res.data || [];
    },
  });

  const { data: bookings = [], isLoading: loadingBookings } = useQuery<Booking[]>({
    queryKey: ["proxy", "bookings"],
    queryFn: async () => {
      const res = await apiGet<{ success: boolean; data: Booking[] }>("/proxy/bookings");
      return res.data || [];
    },
  });

  const { data: activities = [] } = useQuery<ProxyActivityLog[]>({
    queryKey: ["proxy", "activity"],
    queryFn: async () => {
      const res = await apiGet<{ success: boolean; data: ProxyActivityLog[] }>("/proxy/activity");
      return res.data || [];
    },
  });

  const pendingApprovals = workers.filter((w: any) => w.authorization?.status === "pending").length;
  const activeRepresented = workers.filter((w: any) => w.authorization?.status === "approved").length;
  const pendingRequests = bookings.filter((b) => b.status === "pending" || b.status === "negotiating").length;

  return (
    <DashboardLayout role="proxy" topbarRight={<UserChip showBell />}>
      <div className="space-y-6" data-testid="proxy-dashboard">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Proxy Representative Portal</h1>
            <p className="mt-1 text-sm text-slate-600">
              Managing digital opportunities and communications on behalf of skilled non-smartphone workers.
            </p>
          </div>
          <Link to="/proxy/workers/new">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2" data-testid="add-worker-representation-button">
              <UserPlus className="h-4 w-4" /> Add Represented Worker
            </Button>
          </Link>
        </div>

        {/* Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Active Workers</CardTitle>
              <Users className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{activeRepresented}</div>
              <p className="text-xs text-slate-500 mt-1">Approved & active profiles</p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Pending Approvals</CardTitle>
              <ShieldCheck className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{pendingApprovals}</div>
              <p className="text-xs text-slate-500 mt-1">Awaiting admin verification</p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Active Job Inquiries</CardTitle>
              <Inbox className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{pendingRequests}</div>
              <p className="text-xs text-slate-500 mt-1">Requiring decision or negotiation</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Managed Workers List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Your Represented Workers</h2>
              <Link to="/proxy/workers" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {loadingWorkers ? (
              <div className="py-8 text-center text-slate-500 text-sm">Loading workers...</div>
            ) : workers.length === 0 ? (
              <Card className="border-dashed p-8 text-center bg-slate-50">
                <Users className="mx-auto h-10 w-10 text-slate-400 mb-3" />
                <h3 className="font-semibold text-slate-900">No workers linked yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
                  Add non-smartphone workers in your community to help them receive local jobs and fair prices.
                </p>
                <Link to="/proxy/workers/new">
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
                    Add First Worker
                  </Button>
                </Link>
              </Card>
            ) : (
              <div className="space-y-3">
                {workers.map((worker: any) => (
                  <Card key={worker.id} className="border-slate-200 p-4 shadow-sm" data-testid={`worker-card-${worker.id}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{worker.fullName}</span>
                          <Badge variant="outline" className="text-xs capitalize">
                            {worker.serviceCategory}
                          </Badge>
                          {worker.authorization?.status === "approved" ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">
                              <CheckCircle2 className="h-3 w-3 mr-1" /> Authorized
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-50 text-amber-700 border-amber-200">
                              <AlertCircle className="h-3 w-3 mr-1" /> Pending Admin Review
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {worker.phone}
                          </span>
                          <span>• {worker.location?.area || "Kalyan"}</span>
                          <span>• {worker.experienceYears} yrs exp</span>
                          <span className="text-slate-700 font-medium">Consent: {worker.authorization?.consentMethod?.replace('_', ' ')}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link to={`/proxy/workers`}>
                          <Button size="sm" variant="outline" className="text-xs">
                            Manage
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {/* Recent Bookings */}
            <div className="pt-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold text-slate-900">Recent Job Requests</h2>
                <Link to="/proxy/bookings" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
                  All requests <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              {loadingBookings ? (
                <div className="py-6 text-center text-slate-500 text-sm">Loading bookings...</div>
              ) : bookings.length === 0 ? (
                <Card className="border-slate-200 p-6 text-center text-xs text-slate-500 bg-white">
                  No active job requests for your represented workers.
                </Card>
              ) : (
                <div className="space-y-3">
                  {bookings.slice(0, 3).map((booking: any) => (
                    <Card key={booking.id} className="p-4 border-slate-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm capitalize">{booking.serviceCategory}</span>
                            <Badge variant="secondary" className="text-[11px] capitalize">
                              {booking.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Worker: <span className="font-medium text-slate-800">{booking.worker?.fullName || booking.workerDetails?.fullName}</span> • Customer: {booking.customer?.name}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-sm text-slate-900">₹{booking.offeredPrice || "TBD"}</div>
                          <Link to="/proxy/bookings">
                            <Button size="xs" variant="ghost" className="text-blue-600 text-xs p-0 h-auto mt-1">
                              Review Decision →
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Activity Logs Sidebar */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Recent Activity Trail</h2>
            <Card className="border-slate-200 p-4">
              {activities.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No recorded activity yet.</p>
              ) : (
                <div className="space-y-3">
                  {activities.slice(0, 8).map((act) => (
                    <div key={act.id} className="text-xs border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between text-slate-500 mb-0.5">
                        <span className="font-medium capitalize text-slate-800">{act.action.replace('_', ' ')}</span>
                        <span>{new Date(act.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-slate-600 leading-snug">{act.details}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
