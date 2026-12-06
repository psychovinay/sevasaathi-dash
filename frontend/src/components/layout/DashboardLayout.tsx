import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import type { Role } from "@/config/navigation";
import Sidebar from "@/components/layout/Sidebar";
import PreviewSwitcher from "@/components/layout/PreviewSwitcher";
import Logo from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

interface DashboardLayoutProps {
  role: Role;
  /** Right side of the top bar (profile, online toggle, ...). */
  topbarRight?: ReactNode;
  children: ReactNode;
}

// Shared shell for every dashboard: fixed sidebar on desktop, slide-in sheet on mobile.
export default function DashboardLayout({ role, topbarRight, children }: DashboardLayoutProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-slate-50">
      <PreviewSwitcher />
      <div className="flex">
        <aside className="sticky top-10 hidden h-[calc(100vh-2.5rem)] w-64 shrink-0 overflow-y-auto border-r border-slate-200 bg-white lg:block">
          <Sidebar role={role} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-10 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6" data-testid="dashboard-topbar">
            <div className="flex items-center gap-2 lg:hidden">
              <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Open navigation" data-testid="dashboard-mobile-menu-button">
                <Menu className="h-5 w-5" />
              </Button>
              <Logo size="sm" />
            </div>
            <div className="hidden lg:block" />
            <div className="flex items-center gap-3">{topbarRight}</div>
          </header>
          <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0" data-testid="dashboard-mobile-sheet">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Sidebar role={role} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
