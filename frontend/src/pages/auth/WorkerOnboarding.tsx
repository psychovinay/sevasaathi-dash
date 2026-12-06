import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Loader2, LogOut } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import WorkerProfileFields, { EMPTY_WORKER_PROFILE, parseSkills } from "@/components/worker/WorkerProfileFields";
import { Button } from "@/components/ui/button";
import { workerService } from "@/services/authService";
import { ME_KEY, useMe } from "@/hooks/useAuth";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { endSession } from "@/lib/session";
import type { MePayload, WorkerProfileInput } from "@/types/api";

// Workers who signed up with Google finish their work profile here before reaching the dashboard.
export default function WorkerOnboarding() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<WorkerProfileInput>(EMPTY_WORKER_PROFILE);
  const [skillsText, setSkillsText] = useState("");
  const mutation = useMutation({
    mutationFn: () => workerService.completeProfile({ ...profile, skills: parseSkills(skillsText) }),
    onSuccess: (workerProfile) => {
      qc.setQueryData<MePayload | null>(ME_KEY, (old) => (old ? { ...old, workerProfile } : old));
      navigate("/worker", { replace: true });
    },
  });
  const errors = fieldErrors(mutation.error);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <AuthShell wide title={`Complete your work profile${me ? `, ${me.user.name.split(" ")[0]}` : ""}`} subtitle="Tell customers what you do. Our team verifies every profile before it goes live.">
      <form className="space-y-5" onSubmit={onSubmit} noValidate data-testid="worker-onboarding-form">
        {mutation.isError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert" data-testid="worker-onboarding-error">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {errorMessage(mutation.error)}
          </div>
        )}
        <WorkerProfileFields value={profile} onChange={setProfile} errors={errors} skillsText={skillsText} onSkillsTextChange={setSkillsText} testIdPrefix="onboarding" />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button type="button" variant="ghost" className="h-11" onClick={() => endSession("/login")} data-testid="worker-onboarding-logout-button">
            <LogOut className="h-4 w-4" /> Log out
          </Button>
          <Button type="submit" className="h-11 px-6 font-semibold" disabled={mutation.isPending} data-testid="worker-onboarding-submit-button">
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Submit for verification
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}
