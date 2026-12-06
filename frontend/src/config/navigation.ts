import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard, Search, CalendarCheck, Bell, User, Inbox, Wallet, Clock,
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
    { key: "notifications", label: "Notifications", icon: Bell, path: "/customer/notifications" },
    { key: "profile", label: "Profile", icon: User, path: "/customer/profile" },
  ],
  worker: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/worker" },
    { key: "bookings", label: "Bookings", icon: Inbox, path: "/worker/bookings" },
    { key: "earnings", label: "Earnings", icon: Wallet, path: "/worker/earnings" },
    { key: "profile", label: "Profile", icon: User, path: "/worker/profile" },
    { key: "availability", label: "Availability", icon: Clock, path: "/worker/availability" },
  ],
  admin: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/admin" },
    { key: "workers", label: "Workers", icon: Users, path: "/admin/workers" },
    { key: "add-worker", label: "Add Worker", icon: UserPlus, path: "/admin/workers/new" },
    { key: "customers", label: "Customers", icon: UserCheck, path: "/admin/customers" },
    { key: "bookings", label: "Bookings", icon: Briefcase, path: "/admin/bookings" },
    { key: "ivr-logs", label: "IVR Logs", icon: PhoneCall, path: "/admin/calls" },
    { key: "reports", label: "Reports", icon: BarChart3, path: "/admin/reports" },
  ],
};


export const PUBLIC_NAV = [
  { label: "Home", href: "#home" },
  { label: "Services", href: "#services" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "About", href: "#about" },
];
