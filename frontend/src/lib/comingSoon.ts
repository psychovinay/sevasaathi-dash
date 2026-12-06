import { toast } from "sonner";

// Single place that answers "this isn't built yet". Every Phase 2+ action calls this,
// so nothing pretends to work: no data is saved, sent or booked.
export function comingSoon(feature: string) {
  toast.info(`${feature} will be available soon`, {
    description: "This feature is currently being finalized.",
  });
}
