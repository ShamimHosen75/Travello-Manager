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
import { CLIENT_TYPE_LABELS, clientLedgerQuery, clientStatementQuery, money } from "@/lib/clients";
import { sourceLabel } from "@/lib/journal";
import { membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/clients/ledger")({
  head: () => ({
    meta: [
      { title: "Client ledger — Travello-Manager" },
      {
        name: "description",
        content:
          "Every client's balance with their invoices, receipts, advances and a dated statement of posted entries.",
      },
      { property: "og:title", content: "Client ledger — Travello-Manager" },
      {
        property: "og:description",
        content: "Client balances, invoices, payments, credits and full statements.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClientLedgerPage,
});

function ClientLedgerPage() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";

  const ledger = useQuery(clientLedgerQuery(orgId, search));
  const statement = useQuery(clientStatementQuery(orgId, selected ?? undefined));

  const rows = ledger.data ?? [];
  const current = rows.find((r) => r.client_id === selected) ?? null;

  const totals = rows.reduce(
    (acc, r) => ({
      invoiced: acc.invoiced + Number(r.invoiced),
      received: acc.received + Number(r.received),
      credit: acc.credit + Number(r.credit),
      balance: acc.balance + Number(r.balance),
    }),
    { invoiced: 0, received: 0, credit: 0, balance: 0 },
  );

  const lines = useMemo(() => {
    let running = 0;
    return (statement.data ?? []).map((l) => {
      running += Number(l.amount);
      return { ...l, running };
    });
  }, [statement.data]);

  return (
    <AppShell title="Client ledger">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            className="max-w-xs"
            aria-label="Search clients"
            placeholder="Search client name or code"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="ml-auto flex gap-2">
            <Button variant="outline" asChild>
              <Link to="/clients">Clients</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/invoices">Invoices</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Outstanding client dues</CardDescription>
              <CardTitle className="text-xl">{money(totals.balance, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Invoiced (posted)</CardDescription>
              <CardTitle className="text-xl">{money(totals.invoiced, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Received</CardDescription>
              <CardTitle className="text-xl">{money(totals.received, currency)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Advances held</CardDescription>
              <CardTitle className="text-xl">{money(totals.credit, currency)}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {ledger.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : ledger.error ? (
          <p className="text-sm text-destructive">
            We could not load the client ledger. Please refresh and try again.
          </p>
        ) : rows.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Nothing to show yet</CardTitle>
              <CardDescription>
                Add a client and post an invoice — their balance and statement appear here.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Balances</CardTitle>
              <CardDescription>
                Worked out from posted entries only. Pick a row to see that client&apos;s statement.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Client</TableHead>
                      <TableHead className="hidden md:table-cell">Type</TableHead>
                      <TableHead className="text-right">Invoiced</TableHead>
                      <TableHead className="text-right">Received</TableHead>
                      <TableHead className="text-right">Advance</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead className="w-28 text-right">Statement</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow
                        key={r.client_id}
                        data-state={selected === r.client_id ? "selected" : undefined}
                      >
                        <TableCell>
                          <Link
                            to="/clients/$clientId"
                            params={{ clientId: r.client_id }}
                            className="font-medium hover:underline"
                          >
                            {r.name}
                          </Link>
                          <span className="block font-mono text-xs text-muted-foreground">
                            {r.client_code}
                          </span>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm">
                          {CLIENT_TYPE_LABELS[r.type]}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {money(r.invoiced, currency)}
                          <span className="block text-muted-foreground">
                            {r.invoice_count} invoices
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {money(r.received, currency)}
                          <span className="block text-muted-foreground">
                            {r.payment_count} receipts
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
                            variant={selected === r.client_id ? "secondary" : "outline"}
                            onClick={() => setSelected(r.client_id)}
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
                Dues and advances in date order, with a running balance. Closing balance{" "}
                {money(current.balance, currency)}.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {statement.isLoading ? (
                <Skeleton className="m-4 h-32" />
              ) : lines.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No posted entries for this client yet.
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
                        <TableHead className="text-right">Charge</TableHead>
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
