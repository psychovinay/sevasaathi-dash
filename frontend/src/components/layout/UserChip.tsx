import { Bell, ChevronDown } from "lucide-react";
import { comingSoon } from "@/lib/comingSoon";

interface UserChipProps {
  name: string;
  initials: string;
  testId: string;
  showBell?: boolean;
}

// Top-bar profile chip. Phase 1: purely presentational (no account menu yet).
export default function UserChip({ name, initials, testId, showBell = false }: UserChipProps) {
  return (
    <>
      {showBell && (
        <button type="button" onClick={() => comingSoon("Notifications")} className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700" aria-label="Notifications" data-testid="topbar-notifications-button">
          <Bell className="h-5 w-5" />
          <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
        </button>
      )}
      <button type="button" onClick={() => comingSoon("Account menu")} className="inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-slate-100" data-testid={testId}>
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">{initials}</span>
        <span className="hidden text-sm font-semibold text-slate-800 sm:inline">{name}</span>
        <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:inline" />
      </button>
    </>
  );
}
