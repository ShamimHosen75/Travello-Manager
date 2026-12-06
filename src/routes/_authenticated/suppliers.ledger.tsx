import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { sourceLabel } from "@/lib/journal";
import { membershipQuery } from "@/lib/org";
import { SUPPLIER_TYPE_LABELS, supplierLedgerQuery, supplierStatementQuery } from "@/lib/suppliers";

export const Route = createFileRoute("/_authenticated/suppliers/ledger")({
  head: () => ({
    meta: [
      { title: "Supplier ledger — Travello-Manager" },
      {
        name: "description",
        content:
          "Every supplier's balance with their bills, payments, advances and a dated statement of posted entries.",
      },
      { property: "og:title", content: "Supplier ledger — Travello-Manager" },
      {
        property: "og:description",
        content: "Supplier balances, bills, payments, credits and full statements.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SupplierLedgerPage,
});

function SupplierLedgerPage() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";

  const ledger = useQuery(supplierLedgerQuery(orgId, search));
  const statement = useQuery(supplierStatementQuery(orgId, selected ?? undefined));

  const rows = ledger.data ?? [];
  const current = rows.find((r) => r.supplier_id === selected) ?? null;

  const totals = rows.reduce(
    (acc, r) => ({
      billed: acc.billed + Number(r.billed),
      paid: acc.paid + Number(r.paid),
      credit: acc.credit + Number(r.credit),
      balance: acc.balance + Number(r.balance),
    }),
    { billed: 0, paid: 0, credit: 0, balance: 0 },
  );

  const lines = useMemo(() => {
    let running = 0;
    return (statement.data ?? []).map((l) => {
      running += Number(l.amount);
      return { ...l, running };
    });
  }, [statement.data]);

  return (
    <AppShell title="Supplier ledger">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            className="max-w-xs"
            aria-label="Search suppliers"
            placeholder="Search supplier name or code"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="ml-auto flex gap-2">
            <Button variant="outline" asChild>
              <Link to="/suppliers">Suppliers</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Outstanding supplier payables</CardDescription>
              <CardTitle className="text-xl">{money(totals.balance, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Billed (posted)</CardDescription>
              <CardTitle className="text-xl">{money(totals.billed, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Paid</CardDescription>
              <CardTitle className="text-xl">{money(totals.paid, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Advances paid out</CardDescription>
              <CardTitle className="text-xl">{money(totals.credit, currency)}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {ledger.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : ledger.error ? (
          <p className="text-sm text-destructive">
            We could not load the supplier ledger. Please refresh and try again.
          </p>
        ) : rows.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Nothing to show yet</CardTitle>
              <CardDescription>
                Add a supplier and post a bill — their balance and statement appear here.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Balances</CardTitle>
              <CardDescription>
                Worked out from posted entries only. Pick a row to see that supplier&apos;s
                statement.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Supplier</TableHead>
                      <TableHead className="hidden md:table-cell">Type</TableHead>
                      <TableHead className="text-right">Billed</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Advance</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead className="w-28 text-right">Statement</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow
                        key={r.supplier_id}
                        data-state={selected === r.supplier_id ? "selected" : undefined}
                      >
                        <TableCell>
                          <Link
                            to="/suppliers/$supplierId"
                            params={{ supplierId: r.supplier_id }}
                            className="font-medium hover:underline"
                          >
                            {r.name}
                          </Link>
                          <span className="block font-mono text-xs text-muted-foreground">
                            {r.supplier_code}
                          </span>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm">
                          {SUPPLIER_TYPE_LABELS[r.type]}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {money(r.billed, currency)}
                          <span className="block text-muted-foreground">{r.bill_count} bills</span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {money(r.paid, currency)}
                          <span className="block text-muted-foreground">
                            {r.payment_count} payments
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {money(r.credit, currency)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-medium">
                          {money(r.balance, currency)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant={selected === r.supplier_id ? "secondary" : "outline"}
                            onClick={() => setSelected(r.supplier_id)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {current && (
          <Card>
            <CardHeader>
              <CardTitle>Statement — {current.name}</CardTitle>
              <CardDescription>
                Bills and payments in date order, with a running balance. Closing balance{" "}
                {money(current.balance, currency)}.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {statement.isLoading ? (
                <Skeleton className="m-4 h-32" />
              ) : lines.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No posted entries for this supplier yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Entry</TableHead>
                        <TableHead className="hidden md:table-cell">Source</TableHead>
                        <TableHead className="hidden lg:table-cell">Memo</TableHead>
                        <TableHead className="text-right">Billed</TableHead>
                        <TableHead className="text-right">Paid / credit</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lines.map((l, i) => (
                        <TableRow key={`${l.entry_id}-${i}`}>
                          <TableCell className="text-sm">{l.entry_date}</TableCell>
                          <TableCell className="font-mono text-xs">
                            <Link
                              to="/journal/$entryId"
                              params={{ entryId: l.entry_id }}
                              className="hover:underline"
                            >
                              {l.entry_no}
                            </Link>
                            {l.status === "reversed" && (
                              <Badge variant="outline" className="ml-1">
                                reversed
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm">
                            {sourceLabel(l.source_type)}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                            {l.memo ?? "—"}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {Number(l.amount) > 0 ? money(l.amount, currency) : "—"}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {Number(l.amount) < 0 ? money(-Number(l.amount), currency) : "—"}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(l.running, currency)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
