import { NavLink } from "react-router-dom";
import { Eye } from "lucide-react";
import { PREVIEW_ROUTES } from "@/config/navigation";
import { useHealth } from "@/hooks/useApi";
import { cn } from "@/lib/utils";

// Phase 1 only: lets reviewers jump between the four layouts without a login.
// Replaced by real sign-in and role-based routing in a later phase.
function ApiStatus() {
  const { data, isError, isPending } = useHealth();
  const db = data?.database.state;
  const state = isPending ? "checking" : isError ? "api-offline" : db === "connected" ? "connected" : "db-offline";
  const label = { checking: "Checking API…", "api-offline": "API offline", connected: "API · DB connected", "db-offline": "API up · DB not connected" }[state];
  const dot = { checking: "bg-slate-400", "api-offline": "bg-red-500", connected: "bg-emerald-400", "db-offline": "bg-amber-400" }[state];
  return (
    <span className="hidden items-center gap-1.5 text-xs text-slate-300 md:inline-flex" data-testid="preview-api-status" data-state={state}>
      <span className={cn("h-2 w-2 rounded-full", dot)} />
      {label}
    </span>
  );
}

export default function PreviewSwitcher() {
  return (
    <div className="sticky top-0 z-50 border-b border-slate-800 bg-slate-900 text-white" data-testid="preview-switcher">
      <div className="mx-auto flex h-10 max-w-[1440px] items-center gap-3 px-3 sm:px-5">
        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-200">
          <Eye className="h-3.5 w-3.5 text-blue-400" />
          <span className="hidden sm:inline">Phase 1 Preview ·</span> View as
        </span>
        <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none]" aria-label="Preview pages">
          {PREVIEW_ROUTES.map((r) => (
            <NavLink
              key={r.key}
              to={r.path}
              end
              data-testid={`preview-switch-${r.key}`}
              className={({ isActive }) =>
                cn(
                  "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150",
                  isActive ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white",
                )
              }
            >
              {r.label}
            </NavLink>
          ))}
        </nav>
        <ApiStatus />
      </div>
    </div>
  );
}
