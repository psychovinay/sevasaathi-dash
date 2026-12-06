import { useState } from "react";
import { Menu } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { PUBLIC_NAV } from "@/config/navigation";
import { Link } from "react-router-dom";
import { useMe, homeFor } from "@/hooks/useAuth";

export default function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const { data: me } = useMe();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-md" data-testid="public-navbar">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {PUBLIC_NAV.map((l) => (
            <a key={l.href} href={l.href} className="text-[15px] font-medium text-slate-700 transition-colors duration-150 hover:text-blue-600" data-testid={`nav-link-${l.href.slice(1)}`}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {me ? (
            <Link to={homeFor(me)} className="inline-flex h-10 items-center rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-blue-700" data-testid="nav-dashboard-button">
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="inline-flex h-10 items-center rounded-lg border border-blue-600 px-5 text-sm font-semibold text-blue-600 transition-colors duration-150 hover:bg-blue-50" data-testid="nav-login-button">
                Login
              </Link>
              <Link to="/register" className="inline-flex h-10 items-center rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-blue-700" data-testid="nav-get-started-button">
                Get Started
              </Link>
            </>
          )}
        </div>
        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(true)} aria-label="Open menu" data-testid="nav-mobile-menu-button">
          <Menu className="h-5 w-5" />
        </Button>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-72 p-6" data-testid="nav-mobile-sheet">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Logo size="sm" />
          <nav className="mt-8 flex flex-col gap-1" aria-label="Mobile">
            {PUBLIC_NAV.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-[15px] font-medium text-slate-700 hover:bg-slate-50" data-testid={`mobile-nav-link-${l.href.slice(1)}`}>
                {l.label}
              </a>
            ))}
          </nav>
          <div className="mt-6 flex flex-col gap-2">
            {me ? (
              <Link to={homeFor(me)} className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-600 text-sm font-semibold text-white" data-testid="mobile-nav-dashboard-button">Go to Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="inline-flex h-11 items-center justify-center rounded-lg border border-blue-600 text-sm font-semibold text-blue-600" data-testid="mobile-nav-login-button">Login</Link>
                <Link to="/register" className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-600 text-sm font-semibold text-white" data-testid="mobile-nav-get-started-button">Get Started</Link>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
