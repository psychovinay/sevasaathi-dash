import { Loader2, BellOff } from "lucide-react";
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

// Full-page notification list, shared by /customer/notifications and /worker/notifications.
export default function NotificationsFeed() {
  const { data, isPending } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const onClickItem = (n: Notification) => {
    if (!n.read) markRead.mutate(n.id);
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-card)]" data-testid="notifications-feed">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
        <p className="text-sm font-semibold text-slate-900">
          {data ? `${data.total} notification${data.total === 1 ? "" : "s"}` : "Notifications"}
          {data && data.unread > 0 && <span className="ml-2 text-xs font-medium text-blue-600">({data.unread} unread)</span>}
        </p>
        {data && data.unread > 0 && (
          <button type="button" onClick={() => markAllRead.mutate()} className="text-xs font-semibold text-blue-600 hover:text-blue-700" data-testid="notifications-feed-mark-all-read">
            Mark all read
          </button>
        )}
      </div>
      {isPending && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        </div>
      )}
      {data && data.items.length === 0 && (
        <div className="flex flex-col items-center px-6 py-14 text-center" data-testid="notifications-feed-empty">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><BellOff className="h-6 w-6" /></span>
          <p className="mt-3 font-semibold text-slate-800">No notifications yet</p>
          <p className="mt-1 max-w-sm text-sm text-slate-500">Booking updates and new messages will show up here.</p>
        </div>
      )}
      <div className="divide-y divide-slate-100">
        {data?.items.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => onClickItem(n)}
            className={`block w-full px-5 py-4 text-left transition-colors hover:bg-slate-50 ${n.read ? "" : "bg-blue-50/50"}`}
            data-testid={`notifications-feed-item-${n.id}`}
          >
            <div className="flex items-start gap-3">
              {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />}
              <div className="min-w-0 flex-1">
                <p className={`text-sm ${n.read ? "font-medium text-slate-600" : "font-semibold text-slate-900"}`}>{n.title}</p>
                {n.body && <p className="mt-0.5 text-sm text-slate-500">{n.body}</p>}
                <p className="mt-1.5 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
