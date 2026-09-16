import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { ManualJournalDialog } from "@/components/manual-journal-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  JOURNAL_STATUS_LABELS,
  type JournalStatus,
  entryTotal,
  journalEntriesQuery,
  sourceLabel,
} from "@/lib/journal";
import { can, membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/journal/")({
  head: () => ({
    meta: [
      { title: "Journal book — Travello-Manager" },
      {
        name: "description",
        content:
          "Every posted double-entry journal, its source document and its reversal, in one book.",
      },
      { property: "og:title", content: "Journal book — Travello-Manager" },
      {
        property: "og:description",
        content: "Posted journals, manual entries and reversals for your travel agency.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JournalPage,
});

function JournalPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<JournalStatus | "all">("all");

  const entries = useQuery(journalEntriesQuery(orgId, { from, to, status }));
  const rows = entries.data ?? [];
  const total = rows.reduce((sum, e) => sum + entryTotal(e), 0);

  return (
    <AppShell title="Journal">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Journal book</h2>
            <p className="text-sm text-muted-foreground">
              {rows.length} entr{rows.length === 1 ? "y" : "ies"} · {money(total, currency)} posted
            </p>
          </div>
          {orgId && can(membership, "accounting.post") && (
            <div className="ml-auto">
              <ManualJournalDialog orgId={orgId} currency={currency} />
            </div>
          )}
        </div>

        <Card>
          <CardHeader className="gap-4">
            <div>
              <CardTitle>Entries</CardTitle>
              <CardDescription>
                Written by invoices, bills, payments and lifecycle events — plus your own manual
                entries. Nothing is ever deleted; corrections are reversals.
              </CardDescription>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="grid gap-1">
                <Label htmlFor="je-from" className="text-xs">
                  From
                </Label>
                <Input
                  id="je-from"
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="je-to" className="text-xs">
                  To
                </Label>
                <Input id="je-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as JournalStatus | "all")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="posted">Posted</SelectItem>
                    <SelectItem value="reversed">Reversed</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                    setStatus("all");
                  }}
                >
                  Clear filters
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {entries.isLoading ? (
              <div className="p-4">
                <Skeleton className="h-40 w-full" />
              </div>
            ) : rows.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                No journal entries in this range yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Entry</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="font-medium">
                        <Link
                          to="/journal/$entryId"
                          params={{ entryId: e.id }}
                          className="hover:underline"
                        >
                          {e.entry_no}
                        </Link>
                      </TableCell>
                      <TableCell>{e.entry_date}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {sourceLabel(e.source_type)}
                      </TableCell>
                      <TableCell className="max-w-72 truncate">{e.memo ?? "—"}</TableCell>
                      <TableCell className="text-right">
                        {money(entryTotal(e), currency)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={e.status === "reversed" ? "outline" : "secondary"}>
                          {JOURNAL_STATUS_LABELS[e.status]}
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
