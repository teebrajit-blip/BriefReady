import type { Status } from "@/lib/schema";
import { IconCheck, IconCircleDash, IconHalf } from "./icons";

export const STATUS_COPY: Record<Status, { label: string; description: string }> = {
  confirmed: {
    label: "Confirmed",
    description: "The request states it clearly, and there is a quote.",
  },
  unclear: {
    label: "Unclear",
    description: "Mentioned, but vaguely, tentatively or in conflict with something else.",
  },
  missing: {
    label: "Missing",
    description: "An important topic the request says nothing about, so there is no quote.",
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

