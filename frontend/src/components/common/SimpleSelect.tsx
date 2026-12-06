import type { ReactNode } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface Option {
  value: string;
  label: string;
}

interface SimpleSelectProps {
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder: string;
  testId: string;
  className?: string;
  invalid?: boolean;
  icon?: ReactNode;
}

// Thin wrapper over the shadcn/base-ui Select that renders the option LABEL (base-ui shows raw values).
export default function SimpleSelect({ value, onChange, options, placeholder, testId, className, invalid, icon }: SimpleSelectProps) {
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("w-full bg-white data-[size=default]:h-11", className)} aria-invalid={invalid || undefined} data-testid={testId}>
        {icon}
        <SelectValue>{(v) => (v ? labelOf(v as string) : <span className="text-slate-400">{placeholder}</span>)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} data-testid={`${testId}-option-${o.value}`}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
