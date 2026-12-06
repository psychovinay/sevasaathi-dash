import { ChevronDown, LogOut, Home, User as UserIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuGroup } from "@/components/ui/dropdown-menu";
import { useMe, loginPathFor } from "@/hooks/useAuth";
import { endSession } from "@/lib/session";
import NotificationBell from "@/components/layout/NotificationBell";

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "U";

const ROLE_LABEL = { customer: "Customer", worker: "Worker", admin: "Administrator", proxy: "Trusted Proxy" } as const;

// Signed-in user's chip + account menu. Logout always goes through lib/session.endSession().
export default function UserChip({ showBell = false }: { showBell?: boolean }) {
  const { data: me } = useMe();
  const navigate = useNavigate();
  if (!me) return null;
  const { user } = me;

  return (
    <>
      {showBell && (user.role === "customer" || user.role === "worker") && <NotificationBell role={user.role} />}
      <DropdownMenu>
        <DropdownMenuTrigger className="inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-2 outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-ring" data-testid="topbar-user-menu-trigger">
          {user.picture ? (
            <img src={user.picture} alt="" className="h-8 w-8 rounded-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">{initialsOf(user.name)}</span>
          )}
          <span className="hidden max-w-40 truncate text-sm font-semibold text-slate-800 sm:inline" data-testid="topbar-user-name">{user.name}</span>
          <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:inline" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-xs font-normal text-slate-500">{user.email}</p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-blue-600">{ROLE_LABEL[user.role]}</p>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate("/")} data-testid="user-menu-home">
            <Home className="h-4 w-4" /> SevaSaathi home
          </DropdownMenuItem>
          {(user.role === "customer" || user.role === "worker") && (
            <DropdownMenuItem onClick={() => navigate(`/${user.role}/profile`)} data-testid="user-menu-profile">
              <UserIcon className="h-4 w-4" /> My Profile
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onClick={() => endSession(loginPathFor(user.role))} data-testid="user-menu-logout">
            <LogOut className="h-4 w-4" /> Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
