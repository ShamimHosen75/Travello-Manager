import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tone = "blue" | "cyan" | "purple" | "orange";

const gradient: Record<Tone, string> = {
  blue: "kpi-gradient-blue",
  cyan: "kpi-gradient-cyan",
  purple: "kpi-gradient-purple",
  orange: "kpi-gradient-orange",
};

const chip: Record<Tone, string> = {
  blue: "bg-primary/10 text-primary ring-primary/20",
  cyan: "bg-brand-cyan/15 text-[oklch(0.45_0.12_235)] ring-brand-cyan/25 dark:text-brand-cyan",
  purple: "bg-brand-purple/12 text-brand-purple ring-brand-purple/25",
  orange:
    "bg-brand-orange/15 text-[oklch(0.5_0.16_45)] ring-brand-orange/25 dark:text-brand-orange",
};

const bar: Record<Tone, string> = {
  blue: "from-primary/80 to-primary/0",
  cyan: "from-brand-cyan/80 to-brand-cyan/0",
  purple: "from-brand-purple/80 to-brand-purple/0",
  orange: "from-brand-orange/80 to-brand-orange/0",
};

/** Month-over-month change as a small pill, readable on the gradient cards. */
export function ChangePill({ value }: { value: number | null }) {
  if (value === null) {
    return <span className="text-xs text-white/90">No figures for last month</span>;
  }
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur">
      <Icon className="size-3" aria-hidden="true" />
      {up ? "+" : "−"}
      {Math.abs(value).toFixed(1)}%<span className="font-normal text-white/90">vs last month</span>
    </span>
  );
}

/** A headline figure on a brand gradient: sales, profit, dues, payables. */
export function HeroStat({
  tone,
  icon: Icon,
  label,
  value,
  children,
}: {
  tone: Tone;
  icon: LucideIcon;
  label: string;
  value: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "group relative isolate overflow-hidden rounded-2xl p-5 text-white shadow-lg transition-[transform,box-shadow] duration-300 motion-safe:hover:-translate-y-0.5 hover:shadow-xl",
        gradient[tone],
      )}
    >
      {/* Decorative glow and rings */}
      <div
        aria-hidden
        className="absolute -top-10 -right-10 -z-10 size-40 rounded-full bg-white/15 blur-2xl"
      />
      <div
        aria-hidden
        className="absolute -right-6 -bottom-16 -z-10 size-44 rounded-full border-[18px] border-white/10"
      />

      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-white/90">{label}</p>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/30 backdrop-blur transition-transform duration-300 group-hover:scale-110">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums sm:text-[1.7rem]">
        {value}
      </p>
      <div className="mt-3 space-y-1.5 text-xs text-white/90 [&_a]:font-medium [&_a]:text-white [&_a]:underline [&_a]:underline-offset-2">
        {children}
      </div>
    </div>
  );
}

/** A secondary figure: white card, tinted icon chip and a thin accent bar. */
export function StatCard({
  tone,
  icon: Icon,
  label,
  value,
  children,
}: {
  tone: Tone;
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-[transform,box-shadow,border-color] duration-300 motion-safe:hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md dark:bg-card/80">
      <div
        aria-hidden
        className={cn("absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r", bar[tone])}
      />
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg ring-1",
            chip[tone],
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums 2xl:text-2xl">{value}</p>
      {children && <div className="mt-2 text-xs text-muted-foreground">{children}</div>}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
      {children}
      <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
    </h3>
  );
}
