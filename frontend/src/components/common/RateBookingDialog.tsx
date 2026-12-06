import { useState } from "react";
import { Loader2, Star } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import RatingStars from "@/components/common/RatingStars";
import { useRateBooking } from "@/hooks/useBookings";
import type { Booking } from "@/types/api";

// Shown on a completed booking card. Rated already → a compact read-only summary. Not yet rated
// → a button that opens this dialog (stars + optional comment, 1 to 5, required to submit).
export default function RateBookingDialog({ booking }: { booking: Booking }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const rate = useRateBooking();

  if (booking.rating) {
    return (
      <div className="flex items-center gap-2" data-testid={`booking-${booking.id}-rating-display`}>
        <RatingStars value={booking.rating} size={16} testId={`booking-${booking.id}-rating-stars`} />
        {booking.ratingComment && <span className="truncate text-xs text-slate-500">&ldquo;{booking.ratingComment}&rdquo;</span>}
      </div>
    );
  }

  const onSubmit = () => {
    rate.mutate({ id: booking.id, body: { rating, comment: comment.trim() || undefined } }, { onSuccess: () => setOpen(false) });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 gap-1.5 text-xs font-semibold" })} data-testid={`booking-${booking.id}-rate-button`}>
        <Star className="h-3.5 w-3.5" /> Rate this worker
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm" data-testid={`booking-${booking.id}-rate-dialog`}>
        <DialogHeader>
          <DialogTitle>Rate this booking</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-2 py-2">
            <RatingStars value={rating} onChange={setRating} size={32} testId={`booking-${booking.id}-rate-stars-input`} />
            <p className="text-xs text-slate-500">{rating === 0 ? "Tap a star to rate" : `${rating} out of 5`}</p>
          </div>
          <Textarea
            placeholder="Anything to add? (optional)"
            value={comment}
            maxLength={300}
            onChange={(e) => setComment(e.target.value)}
            data-testid={`booking-${booking.id}-rate-comment-input`}
          />
          <Button
            type="button"
            className="h-10 w-full font-semibold"
            disabled={rating === 0 || rate.isPending}
            onClick={onSubmit}
            data-testid={`booking-${booking.id}-rate-submit-button`}
          >
            {rate.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Submit rating
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
