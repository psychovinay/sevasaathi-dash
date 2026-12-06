import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

// Interactive when `onChange` is given (rating submission), read-only otherwise (display only).
export default function RatingStars({ value, onChange, size = 20, testId }: { value: number; onChange?: (next: number) => void; size?: number; testId?: string }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <div className="flex items-center gap-0.5" role={onChange ? "radiogroup" : undefined} aria-label="Rating" data-testid={testId}>
      {stars.map((n) => (
        <button
          key={n}
          type={onChange ? "button" : undefined}
          disabled={!onChange}
          onClick={() => onChange?.(n)}
          aria-pressed={onChange ? n <= value : undefined}
          className={cn("leading-none", onChange ? "cursor-pointer transition-transform duration-100 hover:scale-110" : "cursor-default")}
          data-testid={testId ? `${testId}-star-${n}` : undefined}
        >
          <Star width={size} height={size} className={n <= value ? "fill-amber-400 text-amber-400" : "fill-transparent text-slate-300"} />
        </button>
      ))}
    </div>
  );
}
