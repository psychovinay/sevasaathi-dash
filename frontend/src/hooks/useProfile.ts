import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authService, workerService } from "@/services/authService";
import { errorMessage } from "@/lib/errors";
import { ME_KEY } from "@/hooks/useAuth";
import type { ChangePasswordInput, UpdateMeInput, UpdateWorkerProfileInput } from "@/types/api";

// Shared by /customer/profile and /worker/profile — editing the User row (name/phone/area).
export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateMeInput) => authService.updateMe(body),
    onSuccess: (me) => {
      qc.setQueryData(ME_KEY, me);
      toast.success("Profile updated");
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: ChangePasswordInput) => authService.changePassword(body),
    onSuccess: () => toast.success("Password changed"),
    onError: (err) => toast.error(errorMessage(err)),
  });
}

// /worker/profile — editing the WorkerProfile row (skills, experience, language, availability...).
export function useUpdateWorkerProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateWorkerProfileInput) => workerService.updateProfile(body),
    onSuccess: (profile) => {
      qc.setQueryData(ME_KEY, (prev: { user: unknown; workerProfile: unknown } | undefined) => (prev ? { ...prev, workerProfile: profile } : prev));
      toast.success("Profile updated");
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

// Shared by both profile pages — shows up instantly in the top-bar chip and everywhere else
// `me.user.picture` is read, since the server returns a fresh cache-busted URL.
export function useUploadAvatar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => authService.uploadAvatar(file),
    onSuccess: ({ picture }) => {
      qc.setQueryData(ME_KEY, (prev: { user: { picture: string } } | undefined) => (prev ? { ...prev, user: { ...prev.user, picture } } : prev));
      toast.success("Photo updated");
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}
