import { useRef } from "react";
import { Camera, Loader2 } from "lucide-react";
import { useMe } from "@/hooks/useAuth";
import { useUploadAvatar } from "@/hooks/useProfile";

const MAX_BYTES = 3 * 1024 * 1024;

function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "U";
}

// Shared by /customer/profile and /worker/profile. The uploaded photo shows up everywhere
// `me.user.picture` is read (top-bar chip included) as soon as the upload succeeds.
export default function AvatarUploader({ testIdPrefix }: { testIdPrefix: string }) {
  const { data: me } = useMe();
  const upload = useUploadAvatar();
  const inputRef = useRef<HTMLInputElement>(null);

  if (!me) return null;

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      upload.reset();
      return;
    }
    if (file.size > MAX_BYTES) return;
    upload.mutate(file);
  };

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]" data-testid={`${testIdPrefix}-avatar-card`}>
      <div className="relative">
        {me.user.picture ? (
          <img src={me.user.picture} alt="" className="h-20 w-20 rounded-full object-cover" referrerPolicy="no-referrer" data-testid={`${testIdPrefix}-avatar-preview`} />
        ) : (
          <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-700" data-testid={`${testIdPrefix}-avatar-preview`}>
            {initialsOf(me.user.name)}
          </span>
        )}
        {upload.isPending && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </span>
        )}
      </div>
      <div>
        <p className="font-semibold text-slate-900">Profile Photo</p>
        <p className="mt-0.5 text-xs text-slate-500">JPEG, PNG or WEBP, up to 3MB.</p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={upload.isPending}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700 disabled:opacity-60"
          data-testid={`${testIdPrefix}-avatar-upload-button`}
        >
          <Camera className="h-3.5 w-3.5" /> Change photo
        </button>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onPick} data-testid={`${testIdPrefix}-avatar-input`} />
      </div>
    </div>
  );
}
