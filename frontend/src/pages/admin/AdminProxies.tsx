import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPatch } from "@/lib/api";
import type { ProxyAuthorizationItem } from "@/types/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ShieldCheck, CheckCircle2, XCircle, Clock, User, Phone, MapPin, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";

export default function AdminProxies() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [selectedAuth, setSelectedAuth] = useState<ProxyAuthorizationItem | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject">("approve");
  const [adminNotes, setAdminNotes] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const { data, isLoading } = useQuery<{ items: ProxyAuthorizationItem[]; total: number }>({
    queryKey: ["admin", "proxies", statusFilter],
    queryFn: async () => {
      const res = await apiGet<{ success: boolean; data: { items: ProxyAuthorizationItem[]; total: number } }>(
        `/admin/proxies?status=${statusFilter}`
      );
      return res.data || { items: [], total: 0 };
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ authId, action, notes }: { authId: string; action: "approve" | "reject"; notes: string }) => {
      return apiPatch(`/admin/proxies/${authId}/approval`, { action, notes });
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "proxies"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "workers"] });
      toast.success(`Proxy authorization ${vars.action}d successfully`);
      setModalOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to review proxy authorization");
    },
  });

  const openReview = (auth: ProxyAuthorizationItem, action: "approve" | "reject") => {
    setSelectedAuth(auth);
    setActionType(action);
    setAdminNotes("");
    setModalOpen(true);
  };

  const items = data?.items || [];

  return (
    <DashboardLayout role="admin" topbarRight={<UserChip showBell />}>
      <div className="space-y-6" data-testid="admin-proxies-page">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Proxy Authorization Management</h1>
            <p className="text-sm text-slate-600">
              Review and verify trusted representatives acting on behalf of non-smartphone workers.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {["pending", "approved", "rejected", "revoked"].map((st) => (
              <Button
                key={st}
                size="sm"
                variant={statusFilter === st ? "default" : "outline"}
                className={`text-xs capitalize ${statusFilter === st ? "bg-blue-600 text-white" : ""}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </Button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-10 text-slate-500 text-sm">Loading authorizations...</div>
        ) : items.length === 0 ? (
          <Card className="p-10 text-center border-dashed">
            <ShieldCheck className="mx-auto h-12 w-12 text-slate-400 mb-3" />
            <h3 className="font-semibold text-slate-900 text-base">No {statusFilter} authorizations</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              There are currently no proxy representation requests in this status.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {items.map((auth) => (
              <Card key={auth.id} className="border-slate-200 shadow-sm" data-testid={`proxy-auth-card-${auth.id}`}>
                <CardContent className="p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-3 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge
                          className={`capitalize text-xs ${
                            auth.status === "approved"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : auth.status === "rejected"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {auth.status}
                        </Badge>
                        <span className="text-xs text-slate-400">
                          Requested: {auth.createdAt ? new Date(auth.createdAt).toLocaleDateString() : "Recent"}
                        </span>
                      </div>

                      {/* Side by side Worker vs Proxy */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        {/* Worker Details */}
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                            Actual Worker (Client)
                          </span>
                          <div className="font-bold text-slate-900 text-sm">{auth.worker?.fullName}</div>
                          <div className="text-xs text-slate-600 flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {auth.worker?.phone}
                          </div>
                          <div className="text-xs text-slate-600 flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {auth.worker?.location?.area || "Kalyan"} • {auth.worker?.serviceCategory}
                          </div>
                        </div>

                        {/* Proxy Details */}
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                            Representative (Proxy)
                          </span>
                          <div className="font-bold text-slate-900 text-sm">{auth.proxy?.name}</div>
                          <div className="text-xs text-slate-600 flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {auth.proxy?.phone}
                          </div>
                          <div className="text-xs text-slate-600">
                            Relationship: <span className="font-medium text-slate-800">{auth.relationship}</span>
                          </div>
                        </div>
                      </div>

                      {/* Consent Details */}
                      <div className="flex flex-wrap items-center gap-x-4 text-xs text-slate-600">
                        <span className="flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Consent Recorded: {auth.consentMethod?.replace('_', ' ')}
                        </span>
                        {auth.notes && (
                          <span className="text-slate-500 italic">"{auth.notes}"</span>
                        )}
                      </div>
                    </div>

                    {/* Action Controls for Admin */}
                    {auth.status === "pending" && (
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1"
                          onClick={() => openReview(auth, "approve")}
                          data-testid={`admin-approve-proxy-${auth.id}`}
                        >
                          <CheckCircle2 className="h-4 w-4" /> Approve & Activate
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 gap-1"
                          onClick={() => openReview(auth, "reject")}
                          data-testid={`admin-reject-proxy-${auth.id}`}
                        >
                          <XCircle className="h-4 w-4" /> Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Review Dialog */}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="capitalize">{actionType} Proxy Authorization</DialogTitle>
              <DialogDescription>
                Confirm your decision regarding {selectedAuth?.proxy?.name} representing worker {selectedAuth?.worker?.fullName}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="admin-note">Administrator Notes (Optional)</Label>
                <Textarea
                  id="admin-note"
                  placeholder="Record any phone verification or review comments..."
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                className={actionType === "approve" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-rose-600 hover:bg-rose-700 text-white"}
                onClick={() => reviewMutation.mutate({ authId: selectedAuth!.id, action: actionType, notes: adminNotes })}
                data-testid="confirm-admin-proxy-review"
              >
                Confirm {actionType === "approve" ? "Approval" : "Rejection"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
