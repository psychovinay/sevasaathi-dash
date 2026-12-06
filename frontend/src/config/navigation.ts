import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard, Search, CalendarCheck, MessageSquare, Bell, User, Inbox, Wallet, Clock,
  Users, UserPlus, UserCheck, Briefcase, PhoneCall, BarChart3,
} from "lucide-react";

export type Role = "customer" | "worker" | "admin";

export interface NavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Route for implemented screens; items without a path are Phase 2+. */
  path?: string;
  badge?: string;
  dot?: boolean;
}

export const SIDEBAR_NAV: Record<Role, NavItem[]> = {
  customer: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/customer" },
    { key: "find-workers", label: "Find Workers", icon: Search },
    { key: "my-bookings", label: "My Bookings", icon: CalendarCheck },
    { key: "messages", label: "Messages", icon: MessageSquare },
    { key: "notifications", label: "Notifications", icon: Bell, dot: true },
    { key: "profile", label: "Profile", icon: User },
  ],
  worker: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/worker" },
    { key: "job-requests", label: "Job Requests", icon: Inbox, badge: "3" },
    { key: "my-bookings", label: "My Bookings", icon: CalendarCheck },
    { key: "earnings", label: "Earnings", icon: Wallet },
    { key: "profile", label: "Profile", icon: User },
    { key: "availability", label: "Availability", icon: Clock },
  ],
  admin: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "workers", label: "Workers", icon: Users },
    { key: "add-worker", label: "Add Worker", icon: UserPlus, path: "/admin" },
    { key: "customers", label: "Customers", icon: UserCheck },
    { key: "bookings", label: "Bookings", icon: Briefcase },
    { key: "ivr-logs", label: "IVR Logs", icon: PhoneCall },
    { key: "reports", label: "Reports", icon: BarChart3 },
  ],
};

export const PREVIEW_ROUTES = [
  { key: "landing", label: "Landing", path: "/" },
  { key: "customer", label: "Customer", path: "/customer" },
  { key: "worker", label: "Worker", path: "/worker" },
  { key: "admin", label: "Admin", path: "/admin" },
] as const;

export const PUBLIC_NAV = [
  { label: "Home", href: "#home" },
  { label: "Services", href: "#services" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "About", href: "#about" },
];
