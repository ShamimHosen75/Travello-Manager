/** Status colours and labels shared by every list in the app. */
export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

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
