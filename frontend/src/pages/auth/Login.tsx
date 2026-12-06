import AuthShell from "@/components/auth/AuthShell";
import LoginForm, { AuthDivider, AuthLink } from "@/components/auth/LoginForm";
import GoogleButton from "@/components/auth/GoogleButton";
import { authService } from "@/services/authService";

export default function Login() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in as a customer or smartphone worker."
      footer={
        <div className="space-y-2">
          <p>New to SevaSaathi? <AuthLink to="/register" testId="login-register-link">Create an account</AuthLink></p>
          <p className="text-slate-500">Administrator? <AuthLink to="/admin/login" testId="login-admin-link">Admin login</AuthLink></p>
        </div>
      }
    >
      <LoginForm submit={authService.login} testIdPrefix="login" />
      <AuthDivider />
      <GoogleButton role="customer" testId="login-google-button" />
      <p className="mt-3 text-center text-xs text-slate-500">Workers with a basic keypad phone don't need to log in — they get job calls automatically.</p>
    </AuthShell>
  );
}
