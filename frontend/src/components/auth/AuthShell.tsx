import type { ReactNode } from "react";
import { BadgeCheck, PhoneCall, ShieldCheck } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { IMAGES } from "@/config/assets";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  variant?: "public" | "admin";
}

// Split layout for every sign-in / sign-up screen: form on the left, brand panel on the right.
export default function AuthShell({ title, subtitle, children, footer, wide = false, variant = "public" }: AuthShellProps) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1fr_minmax(420px,0.8fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Logo />
        <div className="flex flex-1 items-start justify-center py-10 lg:items-center">
          <div className={wide ? "w-full max-w-2xl" : "w-full max-w-md"}>
            <h1 className="text-[28px] font-extrabold leading-tight text-slate-900 sm:text-3xl" data-testid="auth-title">{title}</h1>
            <p className="mt-2 text-slate-600">{subtitle}</p>
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-6 text-sm text-slate-600">{footer}</div>}
          </div>
        </div>
      </div>
      <aside className="relative hidden overflow-hidden bg-blue-600 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-between lg:p-10">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-500/50" aria-hidden="true" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold text-white">
            <BadgeCheck className="h-4 w-4" /> {variant === "admin" ? "Admin Console" : "Inclusive Local Services Platform"}
          </span>
          <h2 className="mt-5 max-w-sm text-3xl font-bold leading-tight text-white">
            {variant === "admin" ? "Onboard workers. Keep the marketplace trusted." : "Find local help. Create more opportunities."}
          </h2>
        </div>
        {variant === "public" && (
          <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl bg-white">
            <img src={IMAGES.heroWorkers} alt="SevaSaathi service partners" className="w-full [filter:brightness(1.05)]" />
          </div>
        )}
        <ul className="relative space-y-3 text-sm text-blue-50">
          <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Passwords are encrypted, sessions stay on the server</li>
          <li className="flex items-center gap-2"><PhoneCall className="h-4 w-4" /> Basic-phone workers are reached by voice call, no app needed</li>
        </ul>
      </aside>
    </div>
  );
}
