import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard, Search, CalendarCheck, MessageSquare, Bell, User, Inbox, Wallet, Clock,
  Users, UserPlus, UserCheck, Briefcase, PhoneCall, BarChart3,
} from "lucide-react";

import type { Role } from "@/types/api";
export type { Role };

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
    { key: "find-workers", label: "Find Workers", icon: Search, path: "/customer/find-workers" },
    { key: "my-bookings", label: "My Bookings", icon: CalendarCheck, path: "/customer/bookings" },
    { key: "messages", label: "Messages", icon: MessageSquare },
    { key: "notifications", label: "Notifications", icon: Bell, dot: true },
    { key: "profile", label: "Profile", icon: User },
  ],
  worker: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/worker" },
    { key: "job-requests", label: "Job Requests", icon: Inbox, path: "/worker/bookings" },
    { key: "my-bookings", label: "My Bookings", icon: CalendarCheck, path: "/worker/bookings" },
    { key: "earnings", label: "Earnings", icon: Wallet },
    { key: "profile", label: "Profile", icon: User },
    { key: "availability", label: "Availability", icon: Clock },
  ],
  admin: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/admin" },
    { key: "workers", label: "Workers", icon: Users, path: "/admin/workers" },
    { key: "add-worker", label: "Add Worker", icon: UserPlus, path: "/admin/workers/new" },
    { key: "customers", label: "Customers", icon: UserCheck, path: "/admin/customers" },
    { key: "bookings", label: "Bookings", icon: Briefcase },
    { key: "ivr-logs", label: "IVR Logs", icon: PhoneCall },
    { key: "reports", label: "Reports", icon: BarChart3 },
  ],
};


export const PUBLIC_NAV = [
  { label: "Home", href: "#home" },
  { label: "Services", href: "#services" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "About", href: "#about" },
];
