import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { StatusBadge } from "@/components/data-table/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DEADLINE_KIND_LABELS, URGENCY_LABELS, deadlinesQuery, urgencyOf } from "@/lib/deadlines";
import { localDateISO } from "@/lib/utils";

const TONE = { overdue: "danger", today: "warning", soon: "info", later: "neutral" } as const;

/** The most urgent dated items: holds, departures, passports, invoices, visas. */
export function AttentionQueue({ orgId }: { orgId: string }) {
  const deadlines = useQuery(deadlinesQuery(orgId));
  const today = localDateISO();
  const urgent = (deadlines.data ?? []).filter((d) => urgencyOf(d.date, today) !== "later");
  const shown = urgent.slice(0, 6);

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">Needs attention</CardTitle>
          <CardDescription>
            {deadlines.isLoading
              ? "Checking dates…"
              : `${urgent.length} items due within 7 days or overdue`}
          </CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/deadlines">
            All deadlines
            <ArrowRight />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="flex-1">
        {deadlines.isLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : deadlines.error ? (
          <p className="text-sm text-destructive">Could not load deadlines.</p>
        ) : shown.length === 0 ? (
          <p className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 text-chart-5" /> Nothing is due this week.
          </p>
        ) : (
          <ul className="divide-y">
            {shown.map((d) => {
              const u = urgencyOf(d.date, today);
              return (
                <li key={d.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <Link
                      {...d.link}
                      className="block truncate text-sm font-medium hover:text-primary hover:underline"
                    >
                      {d.title}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {DEADLINE_KIND_LABELS[d.kind]} · {d.client || d.detail}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusBadge status={u} label={URGENCY_LABELS[u]} tone={TONE[u]} />
                    <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      {d.date.slice(0, 10)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
