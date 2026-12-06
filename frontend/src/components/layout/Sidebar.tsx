import { NavLink } from "react-router-dom";
import type { NavItem, Role } from "@/config/navigation";
import { SIDEBAR_NAV } from "@/config/navigation";
import Logo from "@/components/brand/Logo";
import { comingSoon } from "@/lib/comingSoon";
import { cn } from "@/lib/utils";

const itemBase =
  "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function ItemContent({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <>
      <Icon className="h-[18px] w-[18px] shrink-0" />
      <span className="flex-1 text-left">{item.label}</span>
      {item.badge && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{item.badge}</span>}
      {item.dot && <span className="h-2 w-2 rounded-full bg-red-500" />}
    </>
  );
}

interface SidebarProps {
  role: Role;
  onNavigate?: () => void;
}

export default function Sidebar({ role, onNavigate }: SidebarProps) {
  const pending = SIDEBAR_NAV[role].filter((item) => !item.path);
  return (
    <div className="flex h-full flex-col" data-testid={`sidebar-${role}`}>
      <div className="flex h-[72px] items-center px-5">
        <Logo size="sm" />
      </div>
      <nav className="flex-1 space-y-1 px-3 py-3" aria-label="Dashboard">
        {SIDEBAR_NAV[role].map((item) =>
          item.path ? (
            <NavLink
              key={item.key}
              to={item.path}
              end
              onClick={onNavigate}
              data-testid={`sidebar-${role}-${item.key}`}
              className={({ isActive }) => cn(itemBase, isActive ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25" : "text-slate-700 hover:bg-slate-100")}
            >
              <ItemContent item={item} />
            </NavLink>
          ) : (
            <button
              key={item.key}
              type="button"
              onClick={() => comingSoon(item.label)}
              data-testid={`sidebar-${role}-${item.key}`}
              className={cn(itemBase, "text-slate-700 hover:bg-slate-100")}
              title="Coming in a later module"
            >
              <ItemContent item={item} />
            </button>
          ),
        )}
      </nav>
      {pending.length > 0 && (
        <div className="m-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5">
          <p className="text-xs font-semibold text-blue-800">More coming soon</p>
          <p className="mt-0.5 text-xs leading-relaxed text-blue-700/80">
            {pending.map((i) => i.label).join(", ")} arrive in a later module.
          </p>
        </div>
      )}
    </div>
  );
}
