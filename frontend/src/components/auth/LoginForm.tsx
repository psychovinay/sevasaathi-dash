import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/common/FormField";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { homeFor, useStartSession } from "@/hooks/useAuth";
import type { LoginInput, MePayload } from "@/types/api";

interface LoginFormProps {
  submit: (body: LoginInput) => Promise<MePayload>;
  testIdPrefix: string;
  submitLabel?: string;
}

// Email + password form shared by the user and admin login pages.
export default function LoginForm({ submit, testIdPrefix: p, submitLabel = "Log in" }: LoginFormProps) {
  const [form, setForm] = useState<LoginInput>({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const startSession = useStartSession();
  const mutation = useMutation({
    mutationFn: submit,
    onSuccess: (me) => {
      startSession(me);
      navigate(homeFor(me), { replace: true });
    },
  });
  const errors = fieldErrors(mutation.error);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate data-testid={`${p}-form`}>
      {mutation.isError && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert" data-testid={`${p}-error`}>
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {errorMessage(mutation.error)}
        </div>
      )}
      <FormField label="Email" htmlFor={`${p}-email`} error={errors.email}>
        <Input id={`${p}-email`} type="email" autoComplete="email" className="h-11" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} data-testid={`${p}-email-input`} />
      </FormField>
      <FormField label="Password" htmlFor={`${p}-password`} error={errors.password}>
        <div className="relative">
          <Input
            id={`${p}-password`}
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="h-11 pr-11"
            placeholder="••••••••"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            data-testid={`${p}-password-input`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            data-testid={`${p}-password-toggle`}
            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-slate-400 hover:text-slate-600 focus:outline-none"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </FormField>
      <Button type="submit" className="h-11 w-full text-[15px] font-semibold" disabled={mutation.isPending} data-testid={`${p}-submit-button`}>
        {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {submitLabel}
      </Button>
    </form>
  );
}

export function AuthDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-slate-400">
      <span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

export function AuthLink({ to, children, testId }: { to: string; children: string; testId: string }) {
  return <Link to={to} className="font-semibold text-blue-600 hover:text-blue-700" data-testid={testId}>{children}</Link>;
}
