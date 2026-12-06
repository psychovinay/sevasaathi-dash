import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface LogoProps {
  to?: string;
  className?: string;
  size?: "sm" | "md";
}

// SevaSaathi wordmark: sun rising behind a house roof, "Seva" in navy + "Saathi" in blue.
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 36" className={cn("h-8 w-9", className)} aria-hidden="true">
      <circle cx="20" cy="15" r="7.5" fill="#F59E0B" />
      <path d="M20 15 L20 6" stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M11 9 L14 12" stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M29 9 L26 12" stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M3 21 L20 8 L37 21" fill="none" stroke="#1E3A8A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 20 V33 H31 V20" fill="#FFFFFF" stroke="#1E3A8A" strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="17" y="24" width="6" height="9" rx="1" fill="#2563EB" />
    </svg>
  );
}

export default function Logo({ to = "/", className, size = "md" }: LogoProps) {
  return (
    <Link to={to} className={cn("inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md", className)} data-testid="brand-logo-link">
      <LogoMark className={size === "sm" ? "h-7 w-8" : "h-9 w-10"} />
      <span className={cn("font-extrabold tracking-tight", size === "sm" ? "text-lg" : "text-xl sm:text-[22px]")}>
        <span className="text-brand-navy">Seva</span>
        <span className="text-brand">Saathi</span>
      </span>
    </Link>
  );
}
