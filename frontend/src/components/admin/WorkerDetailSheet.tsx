import type { ReactNode } from "react";
import { PhoneCall, Smartphone, Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ActivationBadge, VerificationBadge } from "@/components/common/StatusBadge";
import { useAdminWorker, useUpdateWorkerStatus } from "@/hooks/useAdmin";
import { DAY_LABELS, SHIFT_LABELS, formatDate, formatPhone, useCategoryName } from "@/lib/labels";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3 py-2.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900">{children}</dd>
    </div>
  );
}

export default function WorkerDetailSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data, isPending } = useAdminWorker(id);
  const update = useUpdateWorkerStatus();
  const categoryName = useCategoryName();
  const w = data?.worker;

  return (
    <Sheet open={!!id} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto p-6 sm:max-w-md" data-testid="worker-detail-sheet">
        <SheetTitle className="text-xl font-bold text-slate-900">{w?.fullName ?? "Worker"}</SheetTitle>
        <SheetDescription className="text-sm text-slate-500">Worker profile</SheetDescription>
        {isPending || !w ? (
          <div className="mt-10 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <VerificationBadge status={w.verificationStatus} testId="worker-detail-verification" />
              <ActivationBadge status={w.activationStatus} testId="worker-detail-activation" />
              {w.ivrEnabled && <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-200" data-testid="worker-detail-ivr"><PhoneCall className="h-3 w-3" /> IVR enabled</span>}
            </div>
            <dl className="mt-4 divide-y divide-slate-100">
              <Row label="Channel">{w.channel === "basic_phone" ? <span className="inline-flex items-center gap-1.5"><PhoneCall className="h-4 w-4 text-blue-600" /> Basic phone (no app login)</span> : <span className="inline-flex items-center gap-1.5"><Smartphone className="h-4 w-4 text-blue-600" /> Smartphone</span>}</Row>
              {data.account && <Row label="Login email">{data.account.email}</Row>}
              <Row label="Mobile">{formatPhone(w.phone)}</Row>
              <Row label="Service">{categoryName(w.serviceCategory)}</Row>
              <Row label="Skills">{w.skills.length ? w.skills.join(", ") : "—"}</Row>
              <Row label="Experience">{w.experienceYears} years</Row>
              <Row label="Location">{[w.location.area, w.location.city, w.location.pincode].filter(Boolean).join(", ")}</Row>
              <Row label="Language">{w.preferredLanguage}</Row>
              <Row label="Availability">{w.availability.days.map((d) => DAY_LABELS[d]).join(", ")}<span className="block text-xs text-slate-500">{SHIFT_LABELS[w.availability.shift]}</span></Row>
              <Row label="Registered">{w.registeredBy === "admin" ? "By admin" : "Self sign-up"} · {formatDate(w.createdAt)}</Row>
              {w.verifiedAt && <Row label="Verified on">{formatDate(w.verifiedAt)}</Row>}
            </dl>
            <div className="mt-6 grid grid-cols-2 gap-2">
              {w.verificationStatus !== "verified" ? (
                <Button className="col-span-2 h-10" disabled={update.isPending} onClick={() => update.mutate({ id: w.id, verificationStatus: "verified", activationStatus: "active" })} data-testid="worker-detail-verify-activate">Verify & activate</Button>
              ) : w.activationStatus === "active" ? (
                <Button variant="outline" className="h-10" disabled={update.isPending} onClick={() => update.mutate({ id: w.id, activationStatus: "inactive" })} data-testid="worker-detail-deactivate">Deactivate</Button>
              ) : (
                <Button className="h-10" disabled={update.isPending} onClick={() => update.mutate({ id: w.id, activationStatus: "active" })} data-testid="worker-detail-activate">Activate</Button>
              )}
              {w.verificationStatus !== "rejected" && (
                <Button variant="outline" className="h-10 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" disabled={update.isPending} onClick={() => update.mutate({ id: w.id, verificationStatus: "rejected" })} data-testid="worker-detail-reject">Reject</Button>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
