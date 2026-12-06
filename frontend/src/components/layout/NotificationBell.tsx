import { Bell, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from "@/hooks/useNotifications";
import type { Notification } from "@/types/api";

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// Bell + dropdown shared by the customer and worker top bars. Polls every 15s; clicking an
// unread item marks it read.
export default function NotificationBell({ role }: { role: "customer" | "worker" }) {
  const { data } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const navigate = useNavigate();
  const unread = data?.unread ?? 0;

  const onClickItem = (n: Notification) => {
    if (!n.read) markRead.mutate(n.id);
  };

  return (
    <Popover>
      <PopoverTrigger
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 outline-none transition-colors hover:bg-slate-100 hover:text-slate-700"
        aria-label="Notifications"
        data-testid="topbar-notifications-button"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white" data-testid="notifications-unread-badge">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
          <p className="text-sm font-semibold text-slate-900">Notifications</p>
          {unread > 0 && (
            <button
              type="button"
              onClick={() => markAllRead.mutate()}
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
              data-testid="notifications-mark-all-read"
            >
              Mark all read
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto" data-testid="notifications-list">
          {!data && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            </div>
          )}
          {data && data.items.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-400">No notifications yet</p>}
          {data?.items.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onClickItem(n)}
              className={`block w-full border-b border-slate-50 px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-slate-50 ${n.read ? "" : "bg-blue-50/60"}`}
              data-testid={`notification-item-${n.id}`}
            >
              <div className="flex items-start gap-2">
                {!n.read && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />}
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm ${n.read ? "font-medium text-slate-600" : "font-semibold text-slate-900"}`}>{n.title}</p>
                  {n.body && <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{n.body}</p>}
                  <p className="mt-1 text-[11px] text-slate-400">{timeAgo(n.createdAt)}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
        <div className="border-t border-slate-100 p-2">
          <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => navigate(`/${role}/notifications`)} data-testid="notifications-view-all">
            View all notifications
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
