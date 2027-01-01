import type { Status } from "@/lib/schema";
import { IconCheck, IconCircleDash, IconHalf } from "./icons";

export const STATUS_COPY: Record<Status, { label: string; description: string }> = {
  confirmed: {
    label: "Confirmed",
    description: "Clearly stated in the request and supported by an exact quote.",
  },
  unclear: {
    label: "Unclear",
    description: "Mentioned in the request, but vaguely, tentatively or in conflict with something else.",
  },
  missing: {
    label: "Missing",
    description: "An important detail not addressed in the request. No supporting information is available.",
  },
};

export default function StatusBadge({
  status,
  size = "md",
}: {
  status: Status;
  size?: "sm" | "md" | "lg";
}) {
  const Icon = status === "confirmed" ? IconCheck : status === "unclear" ? IconHalf : IconCircleDash;
  return (
    <span className={`badge badge-${status} badge-${size}`} data-status={status}>
      <Icon size={size === "lg" ? 17 : 14} />
      <span>{STATUS_COPY[status].label}</span>
    </span>
  );
}

