import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONE_CLASS: Record<StatusTone, string> = {
  success:
    "bg-chart-5/12 text-[oklch(0.42_0.12_160)] ring-chart-5/30 dark:text-[oklch(0.8_0.13_160)]",
  warning:
    "bg-brand-orange/15 text-[oklch(0.5_0.16_45)] ring-brand-orange/30 dark:text-brand-orange",
  danger: "bg-destructive/10 text-destructive ring-destructive/25",
  info: "bg-primary/10 text-primary ring-primary/20",
  neutral: "bg-muted text-muted-foreground ring-border",
};

/** One place that decides the colour of every lifecycle status in the app. */
const STATUS_TONE: Record<string, StatusTone> = {
  // done / good
  confirmed: "success",
  ticketed: "success",
  issued: "success",
  reissued: "success",
  approved: "success",
  delivered: "success",
  completed: "success",
  paid: "success",
  posted: "success",
  converted: "success",
  accepted: "success",
  connected: "success",
  live: "success",
  active: "success",
  // in progress
  inquiry: "info",
  booked: "info",
  draft: "neutral",
  new: "info",
  sent: "info",
  submitted: "info",
  in_process: "info",
  in_progress: "info",
  contacted: "info",
  qualified: "info",
  // needs attention
  held: "warning",
  partial: "warning",
  refund_requested: "warning",
  pending: "warning",
  due_soon: "warning",
  test: "warning",
  // ended badly
  expired: "danger",
  overdue: "danger",
  void: "danger",
  cancelled: "danger",
  rejected: "danger",
  unpaid: "danger",
  lost: "danger",
  declined: "danger",
  failed: "danger",
  // closed
  refunded: "neutral",
  reversed: "neutral",
  inactive: "neutral",
};

export function statusTone(status: string): StatusTone {
  return STATUS_TONE[status] ?? "neutral";
}

export function statusLabel(status: string) {
  const text = status.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function StatusBadge({
  status,
  label,
  tone,
  className,
}: {
  status: string;
  label?: string;
  tone?: StatusTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        TONE_CLASS[tone ?? statusTone(status)],
        className,
      )}
    >
      {label ?? statusLabel(status)}
    </span>
  );
}
