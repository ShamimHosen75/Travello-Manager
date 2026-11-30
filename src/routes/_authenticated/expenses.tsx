import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { ExpenseDialog } from "@/components/expense-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { money } from "@/lib/clients";
import { expensesQuery } from "@/lib/expenses";
import { JOURNAL_STATUS_LABELS } from "@/lib/journal";
import { can, membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/expenses")({
  head: () => ({
    meta: [
      { title: "Expenses — Travello-Manager" },
      {
        name: "description",
        content: "Record rent, salaries, utilities and other running costs of your agency.",
      },
    ],
  }),
  component: ExpensesPage,
});

function ExpensesPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const canView = can(membership, "expense.view");
  const expenses = useQuery({ ...expensesQuery(orgId, { from, to }), enabled: !!orgId && canView });
  const rows = expenses.data ?? [];
  const total = rows.filter((r) => r.status === "posted").reduce((sum, r) => sum + r.amount, 0);

  return (
    <AppShell title="Expenses">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Expenses</h2>
            <p className="text-sm text-muted-foreground">
              {rows.length} expense{rows.length === 1 ? "" : "s"} · {money(total, currency)} spent
            </p>
          </div>
          {orgId && can(membership, "expense.create") && (
            <div className="ml-auto">
              <ExpenseDialog orgId={orgId} />
            </div>
          )}
        </div>

        <Card>
          <CardHeader className="gap-4">
            <div>
              <CardTitle>Running costs</CardTitle>
              <CardDescription>
                Each expense is a journal entry: the expense account is debited and the cash, bank
                or mobile account is credited. To correct one, open it and reverse it.
              </CardDescription>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1">
                <Label htmlFor="ex-from" className="text-xs">
                  From
                </Label>
                <Input
                  id="ex-from"
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="ex-to" className="text-xs">
                  To
                </Label>
                <Input id="ex-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
              <div className="flex items-end">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                  }}
                >
                  Clear filters
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {!canView ? (
              <p className="p-4 text-sm text-muted-foreground">
                Seeing expenses needs the expense view permission.
              </p>
            ) : expenses.isLoading ? (
              <div className="p-4">
                <Skeleton className="h-40 w-full" />
              </div>
            ) : expenses.isError ? (
              <p className="p-4 text-sm text-destructive">{expenses.error.message}</p>
            ) : rows.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No expenses in this range yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Entry</TableHead>
                    <TableHead>Expense type</TableHead>
                    <TableHead className="hidden md:table-cell">Description</TableHead>
                    <TableHead className="hidden sm:table-cell">Paid from</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.entry_id}>
                      <TableCell>{r.entry_date}</TableCell>
                      <TableCell className="font-medium">
                        {can(membership, "accounting.view") ? (
                          <Link
                            to="/journal/$entryId"
                            params={{ entryId: r.entry_id }}
                            className="hover:underline"
                          >
                            {r.entry_no}
                          </Link>
                        ) : (
                          r.entry_no
                        )}
                      </TableCell>
                      <TableCell>{r.expense_account}</TableCell>
                      <TableCell className="hidden max-w-64 truncate md:table-cell">
                        {r.memo ?? "—"}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{r.paid_from ?? "—"}</TableCell>
                      <TableCell className="text-right">{money(r.amount, currency)}</TableCell>
                      <TableCell>
                        <Badge variant={r.status === "reversed" ? "outline" : "secondary"}>
                          {JOURNAL_STATUS_LABELS[r.status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
