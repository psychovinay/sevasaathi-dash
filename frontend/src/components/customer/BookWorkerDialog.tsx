import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import FormField from "@/components/common/FormField";
import { useCreateBooking } from "@/hooks/useBookings";
import { fieldErrors } from "@/lib/errors";
import type { WorkerProfile } from "@/types/api";

interface BookWorkerDialogProps {
  worker: WorkerProfile;
  area: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Confirms a booking request to one worker: optional preferred date, offer price and notes.
export default function BookWorkerDialog({ worker, area, open, onOpenChange }: BookWorkerDialogProps) {
  const [notes, setNotes] = useState("");
  const [offeredPrice, setOfferedPrice] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const create = useCreateBooking();
  const errors = fieldErrors(create.error);

  const reset = () => {
    setNotes("");
    setOfferedPrice("");
    setScheduledDate("");
  };

  const submit = () => {
    create.mutate(
      {
        workerId: worker.id,
        serviceCategory: worker.serviceCategory,
        area: area || worker.location.area,
        notes: notes.trim() || undefined,
        offeredPrice: offeredPrice ? Number(offeredPrice) : undefined,
        scheduledDate: scheduledDate || undefined,
      },
      { onSuccess: () => { onOpenChange(false); reset(); } },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className="sm:max-w-md" data-testid="book-worker-dialog">
        <DialogHeader>
          <DialogTitle>Book {worker.fullName}</DialogTitle>
          <DialogDescription>Send a booking request — {worker.fullName} will accept or decline it from their dashboard.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <FormField label="Preferred date" hint="Optional" htmlFor="book-date">
            <Input id="book-date" type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} data-testid="book-worker-date-input" />
          </FormField>
          <FormField label="Your offer (₹)" hint="Optional — the worker can negotiate" error={errors.offeredPrice} htmlFor="book-price">
            <Input id="book-price" type="number" min={0} placeholder="e.g. 500" value={offeredPrice} onChange={(e) => setOfferedPrice(e.target.value)} data-testid="book-worker-price-input" />
          </FormField>
          <FormField label="Notes for the worker" hint="Optional" error={errors.notes} htmlFor="book-notes">
            <Textarea id="book-notes" rows={3} placeholder="Describe the job…" value={notes} onChange={(e) => setNotes(e.target.value)} data-testid="book-worker-notes-input" />
          </FormField>
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" data-testid="book-worker-cancel-button">Cancel</Button>} />
          <Button onClick={submit} disabled={create.isPending} data-testid="book-worker-submit-button">
            {create.isPending ? "Sending…" : "Send Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
