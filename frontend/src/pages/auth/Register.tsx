import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { AlertCircle, Briefcase, Eye, EyeOff, Loader2, Wrench, Users } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { AuthDivider, AuthLink } from "@/components/auth/LoginForm";
import GoogleButton from "@/components/auth/GoogleButton";
import FormField from "@/components/common/FormField";
import WorkerProfileFields, { EMPTY_WORKER_PROFILE, parseSkills } from "@/components/worker/WorkerProfileFields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authService } from "@/services/authService";
import { homeFor, useStartSession } from "@/hooks/useAuth";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { cn } from "@/lib/utils";
import type { MePayload, WorkerProfileInput } from "@/types/api";

type Kind = "customer" | "worker";

export default function Register() {
  const [params] = useSearchParams();
  const [kind, setKind] = useState<Kind>(params.get("role") === "worker" ? "worker" : "customer");
  const [account, setAccount] = useState({ name: "", email: "", password: "", phone: "", area: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [profile, setProfile] = useState<WorkerProfileInput>(EMPTY_WORKER_PROFILE);
  const [skillsText, setSkillsText] = useState("");
  const navigate = useNavigate();
  const startSession = useStartSession();

  const mutation = useMutation<MePayload, unknown, void>({
    mutationFn: () =>
      kind === "customer"
        ? authService.registerCustomer({ name: account.name, email: account.email, password: account.password, area: account.area, ...(account.phone ? { phone: account.phone } : {}) })
        : authService.registerWorker({ ...profile, skills: parseSkills(skillsText), name: account.name, email: account.email, password: account.password }),
    onSuccess: (me) => {
      startSession(me);
      navigate(homeFor(me), { replace: true });
    },
  });
  const errors = fieldErrors(mutation.error);

  const switchKind = (k: Kind) => {
    setKind(k);
    mutation.reset();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <AuthShell
      wide={kind === "worker"}
      title="Create your account"
      subtitle={kind === "customer" ? "Book trusted local help near you." : "Find work near you. Your profile is reviewed by our team before you go live."}
      footer={<p>Already have an account? <AuthLink to="/login" testId="register-login-link">Log in</AuthLink></p>}
    >
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Account type">
        {([
          { k: "customer", label: "I need a service", icon: Wrench },
          { k: "worker", label: "I'm looking for work", icon: Briefcase },
        ] as const).map((t) => (
          <button
            key={t.k}
            type="button"
            role="tab"
            aria-selected={kind === t.k}
            onClick={() => switchKind(t.k)}
            data-testid={`register-tab-${t.k}`}
            className={cn(
              "inline-flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors duration-150",
              kind === t.k ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      <div className="mt-3 text-center">
        <Link
          to="/register/proxy"
          data-testid="register-as-proxy-link"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-3 py-1.5 rounded-full transition-colors"
        >
          <Users className="h-3.5 w-3.5" /> Represent a non-smartphone worker? Register as Proxy →
        </Link>
      </div>

      <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate data-testid={`register-${kind}-form`}>
        {mutation.isError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert" data-testid="register-error">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {errorMessage(mutation.error)}
          </div>
        )}
        <div className={cn("grid gap-x-5 gap-y-4", kind === "worker" && "sm:grid-cols-2")}>
          <FormField label="Full Name" required error={errors.name}>
            <Input className="h-11" autoComplete="name" placeholder={kind === "worker" ? "e.g. Suresh Jadhav" : "e.g. Raj Patil"} value={account.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} data-testid="register-name-input" />
          </FormField>
          <FormField label="Email" required error={errors.email}>
            <Input className="h-11" type="email" autoComplete="email" placeholder="you@example.com" value={account.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} data-testid="register-email-input" />
          </FormField>
          <FormField label="Password" required error={errors.password} hint="At least 8 characters">
            <div className="relative">
              <Input
                className="h-11 pr-11"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                value={account.password}
                onChange={(e) => setAccount({ ...account, password: e.target.value })}
                data-testid="register-password-input"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                data-testid="register-password-toggle"
                className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FormField>
          {kind === "customer" && (
            <>
              <FormField label="Mobile Number" error={errors.phone} hint="Optional">
                <Input className="h-11" type="tel" inputMode="tel" placeholder="98765 43210" value={account.phone} onChange={(e) => setAccount({ ...account, phone: e.target.value })} data-testid="register-phone-input" />
              </FormField>
              <FormField label="Your Area" error={errors.area} hint="Optional — helps us show nearby workers">
                <Input className="h-11" placeholder="e.g. Kalyan East" value={account.area} onChange={(e) => setAccount({ ...account, area: e.target.value })} data-testid="register-area-input" />
              </FormField>
            </>
          )}
        </div>

        {kind === "worker" && (
          <div className="border-t border-slate-100 pt-5">
            <p className="mb-4 text-sm font-bold text-slate-900">Work profile</p>
            <WorkerProfileFields value={profile} onChange={setProfile} errors={errors} skillsText={skillsText} onSkillsTextChange={setSkillsText} testIdPrefix="register-worker" />
          </div>
        )}

        <Button type="submit" className="h-11 w-full text-[15px] font-semibold" disabled={mutation.isPending} data-testid="register-submit-button">
          {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {kind === "customer" ? "Create customer account" : "Create worker account"}
        </Button>
      </form>
      <AuthDivider />
      <GoogleButton role={kind} label={kind === "customer" ? "Sign up with Google" : "Sign up as worker with Google"} testId="register-google-button" />
    </AuthShell>
  );
}
