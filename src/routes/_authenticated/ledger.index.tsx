import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { accountsQuery, ledgerQuery, sourceLabel } from "@/lib/journal";
import { membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/ledger/")({
  head: () => ({
    meta: [
      { title: "General ledger — Travello-Manager" },
      {
        name: "description",
        content:
          "Account-by-account general ledger with opening balance, movements and running balance.",
      },
      { property: "og:title", content: "General ledger — Travello-Manager" },
      {
        property: "og:description",
        content: "Running balances per account, straight from posted journals.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LedgerPage,
});

const DEBIT_SIDE = new Set(["asset", "expense", "cost_of_sales"]);

function LedgerPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const [accountId, setAccountId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const accounts = useQuery(accountsQuery(orgId));
  const account = (accounts.data ?? []).find((a) => a.id === accountId);
  const lines = useQuery(ledgerQuery(orgId, accountId || undefined, { to }));

  const view = useMemo(() => {
    const all = lines.data ?? [];
    const sign = account && DEBIT_SIDE.has(account.type) ? 1 : -1;
    let running = 0;
    let opening = 0;
    const rows: { key: string; running: number; row: (typeof all)[number] }[] = [];
    for (const line of all) {
      const movement = (Number(line.debit) - Number(line.credit)) * sign;
      running += movement;
      if (from && line.entry_date < from) {
        opening = running;
        continue;
      }
      rows.push({ key: line.line_id, running, row: line });
    }
    const debit = rows.reduce((sum, r) => sum + Number(r.row.debit), 0);
    const credit = rows.reduce((sum, r) => sum + Number(r.row.credit), 0);
    return { rows, opening, closing: running, debit, credit };
  }, [lines.data, account, from]);

  return (
    <AppShell title="General ledger">
      <div className="space-y-6">
        <Card>
          <CardHeader className="gap-4">
            <div>
              <CardTitle>Pick an account</CardTitle>
              <CardDescription>
                Balances come from the journal only. A reversed entry stays visible next to its
                reversal.
              </CardDescription>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1">
                <Label className="text-xs">Account</Label>
                <Select value={accountId} onValueChange={setAccountId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an account" />
                  </SelectTrigger>
                  <SelectContent>
                    {(accounts.data ?? []).map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.code} · {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1">
                <Label htmlFor="lg-from" className="text-xs">
                  From
                </Label>
                <Input
                  id="lg-from"
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="lg-to" className="text-xs">
                  To
                </Label>
                <Input id="lg-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
            </div>
          </CardHeader>
        </Card>

        {!accountId ? (
          <p className="text-sm text-muted-foreground">
            Choose an account above to see its ledger.
          </p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-4">
              {[
                { label: "Opening balance", value: view.opening },
                { label: "Debits", value: view.debit },
                { label: "Credits", value: view.credit },
                { label: "Closing balance", value: view.closing },
              ].map((card) => (
                <Card key={card.label}>
                  <CardHeader className="pb-2">
                    <CardDescription>{card.label}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-lg font-semibold">{money(card.value, currency)}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>{account ? `${account.code} · ${account.name}` : "Ledger"}</CardTitle>
                <CardDescription>
                  {view.rows.length} movement{view.rows.length === 1 ? "" : "s"}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {lines.isLoading ? (
                  <div className="p-4">
                    <Skeleton className="h-40 w-full" />
                  </div>
                ) : view.rows.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground">
                    No posted movements on this account in the selected period.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Entry</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="text-right">Debit</TableHead>
                        <TableHead className="text-right">Credit</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {view.rows.map(({ key, running, row }) => (
                        <TableRow key={key}>
                          <TableCell>{row.entry_date}</TableCell>
                          <TableCell className="font-medium">
                            <Link
                              to="/journal/$entryId"
                              params={{ entryId: row.entry_id }}
                              className="hover:underline"
                            >
                              {row.entry_no}
                            </Link>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {sourceLabel(row.source_type)}
                          </TableCell>
                          <TableCell className="max-w-64 truncate">
                            {row.line_memo ?? row.memo ?? "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            {Number(row.debit) ? money(row.debit, currency) : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            {Number(row.credit) ? money(row.credit, currency) : "—"}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {money(running, currency)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
