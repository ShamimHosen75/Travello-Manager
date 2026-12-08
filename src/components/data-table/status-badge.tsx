import { cn } from "@/lib/utils";
import { statusLabel, statusTone, type StatusTone } from "@/lib/status";

export type { StatusTone };

const TONE_CLASS: Record<StatusTone, string> = {
  success:
    "bg-chart-5/12 text-[oklch(0.42_0.12_160)] ring-chart-5/30 dark:text-[oklch(0.8_0.13_160)]",
  warning:
    "bg-brand-orange/15 text-[oklch(0.5_0.16_45)] ring-brand-orange/30 dark:text-brand-orange",
  danger: "bg-destructive/10 text-destructive ring-destructive/25",
  info: "bg-primary/10 text-primary ring-primary/20",
  neutral: "bg-muted text-muted-foreground ring-border",
};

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
