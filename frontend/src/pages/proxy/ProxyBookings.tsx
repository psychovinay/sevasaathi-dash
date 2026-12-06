import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPatch, apiPost } from "@/lib/api";
import type { Booking } from "@/types/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Inbox, CheckCircle2, XCircle, ArrowUpDown, User, MapPin, Calendar, CheckSquare } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";

export default function ProxyBookings() {
  const queryClient = useQueryClient();
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [counterOpen, setCounterOpen] = useState(false);
  const [counterPrice, setCounterPrice] = useState(500);
  const [counterNote, setCounterNote] = useState("");

  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ["proxy", "bookings"],
    queryFn: async () => {
      const res = await apiGet<{ success: boolean; data: Booking[] }>("/proxy/bookings");
      return res.data || [];
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ bookingId, status }: { bookingId: string; status: "accepted" | "rejected" | "completed" }) => {
      return apiPatch(`/proxy/bookings/${bookingId}/status`, { status });
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["proxy", "bookings"] });
      queryClient.invalidateQueries({ queryKey: ["proxy", "activity"] });
      toast.success(`Worker decision recorded: ${vars.status}`);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update booking status");
    },
  });

  const counterMutation = useMutation({
    mutationFn: async ({ bookingId, price, note }: { bookingId: string; price: number; note: string }) => {
      return apiPost(`/proxy/bookings/${bookingId}/counter`, { price, note });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proxy", "bookings"] });
      queryClient.invalidateQueries({ queryKey: ["proxy", "activity"] });
      toast.success("Counter-offer submitted on behalf of worker");
      setCounterOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to submit counter-offer");
    },
  });

  const handleOpenCounter = (b: Booking) => {
    setSelectedBooking(b);
    setCounterPrice(b.offeredPrice || 500);
    setCounterNote("");
    setCounterOpen(true);
  };

  return (
    <DashboardLayout role="proxy" topbarRight={<UserChip showBell />}>
      <div className="space-y-6" data-testid="proxy-bookings-page">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Represented Worker Bookings</h1>
          <p className="text-sm text-slate-600">
            Receive booking requests, negotiate pricing, and record the worker's genuine decisions.
          </p>
        </div>

        {isLoading ? (
          <div className="text-center py-10 text-slate-500 text-sm">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <Card className="p-10 text-center border-dashed">
            <Inbox className="mx-auto h-12 w-12 text-slate-400 mb-3" />
            <h3 className="font-semibold text-slate-900 text-base">No bookings received yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              When customers find your represented workers and request their services, requests will appear here.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking: any) => {
              const workerName = booking.worker?.fullName || booking.workerDetails?.fullName || "Worker";
              const canAct = (booking.status === "pending" || booking.status === "negotiating") && booking.lastOfferBy === "customer";
              const canComplete = booking.status === "accepted";

              return (
                <Card key={booking.id} className="border-slate-200 shadow-sm" data-testid={`proxy-booking-${booking.id}`}>
                  <CardContent className="p-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="capitalize text-xs font-semibold">
                            {booking.serviceCategory}
                          </Badge>
                          <Badge
                            className={`text-[11px] capitalize ${
                              booking.status === "accepted"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : booking.status === "completed"
                                ? "bg-blue-50 text-blue-700 border-blue-200"
                                : booking.status === "rejected" || booking.status === "cancelled"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {booking.status}
                          </Badge>
                          <span className="text-xs text-slate-400">
                            Round {booking.round || 1} • Last offer by {booking.lastOfferBy}
                          </span>
                        </div>

                        <div className="text-sm font-semibold text-slate-900">
                          Worker: <span className="text-blue-600 font-bold">{workerName}</span> (You represent)
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 text-xs text-slate-600">
                          <span className="flex items-center gap-1 font-medium text-slate-700">
                            <User className="h-3.5 w-3.5 text-slate-400" />
                            Customer: {booking.customer?.name} ({booking.customer?.phone || "Phone verified"})
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {booking.area}
                          </span>
                          {booking.scheduledDate && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" />
                              {new Date(booking.scheduledDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>

                        {booking.notes && (
                          <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-md italic">
                            "{booking.notes}"
                          </p>
                        )}
                      </div>

                      {/* Right Action Controls */}
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <div className="text-right">
                          <span className="text-xs text-slate-400 block">Offered Rate</span>
                          <span className="text-xl font-bold text-slate-900">
                            ₹{booking.offeredPrice || "Open Quote"}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                          {canAct && (
                            <>
                              <Button
                                size="sm"
                                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1"
                                onClick={() => statusMutation.mutate({ bookingId: booking.id, status: "accepted" })}
                                data-testid={`accept-btn-${booking.id}`}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Accept Job
                              </Button>

                              <Button
                                size="sm"
                                variant="outline"
                                className="text-xs gap-1"
                                onClick={() => handleOpenCounter(booking)}
                                data-testid={`counter-btn-${booking.id}`}
                              >
                                <ArrowUpDown className="h-3.5 w-3.5" /> Counter Offer
                              </Button>

                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-xs text-red-600 hover:bg-red-50 hover:text-red-700 gap-1"
                                onClick={() => statusMutation.mutate({ bookingId: booking.id, status: "rejected" })}
                                data-testid={`decline-btn-${booking.id}`}
                              >
                                <XCircle className="h-3.5 w-3.5" /> Decline
                              </Button>
                            </>
                          )}

                          {canComplete && (
                            <Button
                              size="sm"
                              className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1"
                              onClick={() => statusMutation.mutate({ bookingId: booking.id, status: "completed" })}
                              data-testid={`complete-btn-${booking.id}`}
                            >
                              <CheckSquare className="h-3.5 w-3.5" /> Mark Job Complete
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Counter Offer Modal */}
        <Dialog open={counterOpen} onOpenChange={setCounterOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Counter Offer on Behalf of Worker</DialogTitle>
              <DialogDescription>
                Propose a fair adjusted rate after consulting with the worker.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="counter-amt">Proposed Price (₹)</Label>
                <Input
                  id="counter-amt"
                  type="number"
                  min="100"
                  max="100000"
                  step="50"
                  value={counterPrice}
                  onChange={(e) => setCounterPrice(Number(e.target.value))}
                  data-testid="counter-price-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="counter-msg">Explanation Note (Optional)</Label>
                <Textarea
                  id="counter-msg"
                  placeholder="e.g. Worker inspected requirement; materials and extra time required."
                  value={counterNote}
                  onChange={(e) => setCounterNote(e.target.value)}
                  data-testid="counter-note-input"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCounterOpen(false)}>
                Cancel
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white"
                onClick={() => counterMutation.mutate({ bookingId: selectedBooking!.id, price: counterPrice, note: counterNote })}
                data-testid="submit-counter-offer-btn"
              >
                Send Counter Offer
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
