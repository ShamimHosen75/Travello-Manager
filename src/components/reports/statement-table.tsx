import { Card, CardContent } from "@/components/ui/card";
import type { StatementSection } from "@/lib/reports";
import { money } from "@/lib/clients";
import { cn } from "@/lib/utils";

export type StatementBlock =
  | { kind: "section"; section: StatementSection }
  | { kind: "total"; label: string; amount: number; strong?: boolean };

/** A financial statement: account sections with subtotals and result lines. */
export function StatementTable({ blocks, currency }: { blocks: StatementBlock[]; currency: string }) {
  return (
    <Card>
      <CardContent className="p-0">
        <dl className="divide-y text-sm">
          {blocks.map((b, i) =>
            b.kind === "section" ? (
              <div key={i} className="px-4 py-3 sm:px-6">
                <dt className="mb-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  {b.section.title}
                </dt>
                {b.section.rows.length === 0 ? (
                  <dd className="py-1 text-muted-foreground">No entries in this period.</dd>
                ) : (
                  b.section.rows.map((r) => (
                    <dd key={r.account_id} className="flex justify-between gap-4 py-1">
                      <span className="min-w-0 truncate">
                        <span className="mr-2 text-muted-foreground tabular-nums">{r.code}</span>
                        {r.name}
                      </span>
                      <span className="tabular-nums">{money(r.amount, currency)}</span>
                    </dd>
                  ))
                )}
                <dd className="mt-1 flex justify-between gap-4 border-t pt-2 font-medium">
                  <span>Total {b.section.title.toLowerCase()}</span>
                  <span className="tabular-nums">{money(b.section.total, currency)}</span>
                </dd>
              </div>
            ) : (
              <div
                key={i}
                className={cn(
                  "flex justify-between gap-4 px-4 py-3 sm:px-6",
                  b.strong ? "bg-primary/5 text-base font-semibold" : "bg-muted/40 font-medium",
                )}
              >
                <dt>{b.label}</dt>
                <dd
                  className={cn("tabular-nums", b.amount < 0 && "text-destructive")}
                >
                  {money(b.amount, currency)}
                </dd>
              </div>
            ),
          )}
        </dl>
      </CardContent>
    </Card>
  );
}
