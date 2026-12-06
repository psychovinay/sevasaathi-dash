import { toast } from "sonner";

// Single place that answers "this isn't built yet". Every Phase 2+ action calls this,
// so nothing pretends to work: no data is saved, sent or booked.
export function comingSoon(feature: string, phase = 2) {
  toast.info(`${feature} is coming in Phase ${phase}`, {
    description: "This is a Phase 1 preview. Nothing was saved or sent.",
  });
}
