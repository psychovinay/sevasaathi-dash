import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiGet, apiPatch, apiDelete } from "@/lib/api";
import type { WorkerProfile } from "@/types/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, UserPlus, Phone, MapPin, CheckCircle2, Clock, AlertTriangle, ShieldAlert, Edit2 } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";

export default function ProxyWorkers() {
  const queryClient = useQueryClient();
  const [selectedWorker, setSelectedWorker] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);

  const [editForm, setEditForm] = useState({
    fullName: "",
    skills: "",
    experienceYears: 0,
    area: "",
  });

  const { data: workers = [], isLoading } = useQuery<WorkerProfile[]>({
    queryKey: ["proxy", "workers"],
    queryFn: async () => {
      const res = await apiGet<{ success: boolean; data: WorkerProfile[] }>("/proxy/workers");
      return res.data || [];
    },
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: async ({ workerId, isOnline }: { workerId: string; isOnline: boolean }) => {
      return apiPatch(`/proxy/workers/${workerId}/availability`, { isOnline });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proxy", "workers"] });
      toast.success("Worker online availability updated");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update availability");
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async ({ workerId, data }: { workerId: string; data: any }) => {
      return apiPatch(`/proxy/workers/${workerId}/profile`, {
        fullName: data.fullName,
        skills: data.skills.split(",").map((s: string) => s.trim()).filter(Boolean),
        experienceYears: Number(data.experienceYears),
        location: { area: data.area },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proxy", "workers"] });
      toast.success("Worker details updated");
      setEditDialogOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update profile");
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (workerId: string) => {
      return apiDelete(`/proxy/workers/${workerId}/revoke`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proxy", "workers"] });
      toast.success("Worker representation revoked");
      setRevokeDialogOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to revoke representation");
    },
  });

  const openEdit = (worker: any) => {
    setSelectedWorker(worker);
    setEditForm({
      fullName: worker.fullName,
      skills: (worker.skills || []).join(", "),
      experienceYears: worker.experienceYears || 0,
      area: worker.location?.area || "",
    });
    setEditDialogOpen(true);
  };

  return (
    <DashboardLayout role="proxy" topbarRight={<UserChip showBell />}>
      <div className="space-y-6" data-testid="proxy-workers-page">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Represented Workers</h1>
            <p className="text-sm text-slate-600">
              Manage profiles, availability, and representation credentials for your linked workers.
            </p>
          </div>
          <Link to="/proxy/workers/new">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2">
              <UserPlus className="h-4 w-4" /> Add New Worker
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="text-center py-10 text-slate-500 text-sm">Loading workers...</div>
        ) : workers.length === 0 ? (
          <Card className="p-10 text-center border-dashed">
            <Users className="mx-auto h-12 w-12 text-slate-400 mb-3" />
            <h3 className="font-semibold text-slate-900 text-base">No workers under representation</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              You haven't requested authorization to represent any workers yet.
            </p>
            <Link to="/proxy/workers/new">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white text-xs">
                Submit First Request
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workers.map((worker: any) => {
              const isApproved = worker.authorization?.status === "approved";
              return (
                <Card key={worker.id} className="border-slate-200 shadow-sm" data-testid={`worker-manage-card-${worker.id}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg font-bold text-slate-900">{worker.fullName}</CardTitle>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="h-3 w-3" /> {worker.phone}
                        </p>
                      </div>
                      {isApproved ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">
                          <CheckCircle2 className="h-3 w-3 mr-1" /> Approved
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-50 text-amber-700 border-amber-200">
                          <Clock className="h-3 w-3 mr-1" /> Pending Admin Approval
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg">
                      <div>
                        <span className="text-slate-400 block">Category:</span>
                        <span className="font-semibold capitalize text-slate-800">{worker.serviceCategory}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Experience:</span>
                        <span className="font-semibold text-slate-800">{worker.experienceYears} Years</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Location:</span>
                        <span className="font-semibold text-slate-800">{worker.location?.area || "Kalyan"}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Consent:</span>
                        <span className="font-semibold text-slate-800">{worker.authorization?.consentMethod?.replace('_', ' ')}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-2">
                        <Label htmlFor={`avail-${worker.id}`} className="text-xs font-medium cursor-pointer">
                          Worker Available:
                        </Label>
                        <span className={`text-xs font-bold ${worker.isOnline ? "text-emerald-600" : "text-slate-400"}`}>
                          {worker.isOnline ? "Online" : "Offline"}
                        </span>
                      </div>
                      <input
                        id={`avail-${worker.id}`}
                        type="checkbox"
                        checked={worker.isOnline}
                        disabled={!isApproved}
                        onChange={(e) => toggleAvailabilityMutation.mutate({ workerId: worker.id, isOnline: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer disabled:opacity-40"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs gap-1"
                        disabled={!isApproved}
                        onClick={() => openEdit(worker)}
                      >
                        <Edit2 className="h-3 w-3" /> Edit Details
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => {
                          setSelectedWorker(worker);
                          setRevokeDialogOpen(true);
                        }}
                      >
                        Revoke Representation
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Worker Details</DialogTitle>
              <DialogDescription>
                Make permitted adjustments to {selectedWorker?.fullName}'s profile on their behalf.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="fname">Full Name</Label>
                <Input
                  id="fname"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="skills">Skills</Label>
                <Input
                  id="skills"
                  value={editForm.skills}
                  onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="exp">Experience (Years)</Label>
                <Input
                  id="exp"
                  type="number"
                  value={editForm.experienceYears}
                  onChange={(e) => setEditForm({ ...editForm, experienceYears: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="area">Area / Locality</Label>
                <Input
                  id="area"
                  value={editForm.area}
                  onChange={(e) => setEditForm({ ...editForm, area: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white"
                onClick={() => updateProfileMutation.mutate({ workerId: selectedWorker?.id, data: editForm })}
              >
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Revoke Dialog */}
        <Dialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center gap-2 text-red-600">
                <ShieldAlert className="h-5 w-5" />
                <DialogTitle>Revoke Worker Representation</DialogTitle>
              </div>
              <DialogDescription>
                Are you sure you want to revoke your representation of <strong>{selectedWorker?.fullName}</strong>?
                You will no longer be able to manage their bookings or profile.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRevokeDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => revokeMutation.mutate(selectedWorker?.id)}
              >
                Confirm Revocation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
