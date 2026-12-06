import AuthShell from "@/components/auth/AuthShell";
import LoginForm, { AuthLink } from "@/components/auth/LoginForm";
import { authService } from "@/services/authService";

export default function AdminLogin() {
  return (
    <AuthShell
      variant="admin"
      title="Admin login"
      subtitle="For SevaSaathi administrators only."
      footer={<p>Not an admin? <AuthLink to="/login" testId="admin-login-user-link">Customer & worker login</AuthLink></p>}
    >
      <LoginForm submit={authService.adminLogin} testIdPrefix="admin-login" submitLabel="Log in to admin" />
    </AuthShell>
  );
}
