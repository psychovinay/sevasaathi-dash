import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import FormField from "@/components/common/FormField";
import AvatarUploader from "@/components/common/AvatarUploader";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/useAuth";
import { useChangePassword, useUpdateMe } from "@/hooks/useProfile";
import { fieldErrors } from "@/lib/errors";

function ProfileDetailsCard() {
  const { data: me } = useMe();
  const update = useUpdateMe();
  const [name, setName] = useState(me?.user.name ?? "");
  const [phone, setPhone] = useState(me?.user.phone ?? "");
  const [area, setArea] = useState(me?.user.location.area ?? "");
  const errors = fieldErrors(update.error);

  if (!me) return null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    update.mutate({ name, phone, area });
  };

  return (
    <form className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]" onSubmit={onSubmit} data-testid="customer-profile-details-form">
      <h2 className="font-bold text-slate-900">My Details</h2>
      <FormField label="Full Name" required error={errors.name}>
        <Input className="h-11" value={name} onChange={(e) => setName(e.target.value)} data-testid="customer-profile-name-input" />
      </FormField>
      <FormField label="Email" hint="Email can't be changed">
        <Input className="h-11 bg-slate-50 text-slate-500" value={me.user.email} disabled data-testid="customer-profile-email-input" />
      </FormField>
      <FormField label="Mobile Number" error={errors.phone} hint="10-digit Indian mobile number">
        <Input className="h-11" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} data-testid="customer-profile-phone-input" />
      </FormField>
      <FormField label="Area / Locality" error={errors.area}>
        <Input className="h-11" placeholder="e.g. Kalyan East" value={area} onChange={(e) => setArea(e.target.value)} data-testid="customer-profile-area-input" />
      </FormField>
      <Button type="submit" className="h-11 px-6 font-semibold" disabled={update.isPending} data-testid="customer-profile-save-button">
        {update.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
      </Button>
    </form>
  );
}

function PasswordCard() {
  const { data: me } = useMe();
  const changePassword = useChangePassword();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  if (!me?.user.authProviders.includes("password")) return null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    changePassword.mutate(
      { currentPassword, newPassword },
      { onSuccess: () => { setCurrentPassword(""); setNewPassword(""); } },
    );
  };

  return (
    <form className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]" onSubmit={onSubmit} data-testid="customer-profile-password-form">
      <h2 className="font-bold text-slate-900">Change Password</h2>
      <FormField label="Current Password" required>
        <Input className="h-11" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} data-testid="customer-profile-current-password-input" />
      </FormField>
      <FormField label="New Password" required hint="At least 8 characters">
        <Input className="h-11" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} data-testid="customer-profile-new-password-input" />
      </FormField>
      <Button type="submit" className="h-11 px-6 font-semibold" disabled={changePassword.isPending || !currentPassword || newPassword.length < 8} data-testid="customer-profile-change-password-button">
        {changePassword.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Change password
      </Button>
    </form>
  );
}

export default function CustomerProfile() {
  return (
    <DashboardLayout role="customer" topbarRight={<UserChip showBell />}>
      <div className="max-w-xl space-y-6 animate-fade-up" data-testid="customer-profile-page">
        <div>
          <Link to="/customer" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700" data-testid="customer-profile-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-[26px]">My Profile</h1>
        </div>
        <AvatarUploader testIdPrefix="customer-profile" />
        <ProfileDetailsCard />
        <PasswordCard />
      </div>
    </DashboardLayout>
  );
}
