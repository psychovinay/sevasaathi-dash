function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "W";
}

const SIZES = { sm: "h-9 w-9 text-xs", md: "h-11 w-11 text-sm", lg: "h-14 w-14 text-base" } as const;

// Shared by FindWorkers results and the customer/worker booking cards — a worker's photo (or
// initials, if they haven't uploaded one) next to their name.
export default function WorkerAvatar({ picture, name, size = "md", testId }: { picture?: string | null; name: string; size?: keyof typeof SIZES; testId?: string }) {
  if (picture) {
    return <img src={picture} alt="" className={`${SIZES[size]} shrink-0 rounded-full object-cover`} referrerPolicy="no-referrer" data-testid={testId} />;
  }
  return (
    <span className={`inline-flex ${SIZES[size]} shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700`} data-testid={testId}>
      {initialsOf(name)}
    </span>
  );
}
