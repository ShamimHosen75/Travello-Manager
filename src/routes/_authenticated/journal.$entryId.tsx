import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
import { JOURNAL_STATUS_LABELS, journalEntryQuery, reverseJournal, sourceLabel } from "@/lib/journal";
import { can, membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/journal/$entryId")({
  head: () => ({
    meta: [
      { title: "Journal entry — Travello-Manager" },
      {
        name: "description",
        content: "Debit and credit lines of a single posted journal entry, with its reversal link.",
      },
      { property: "og:title", content: "Journal entry — Travello-Manager" },
      {
        property: "og:description",
        content: "Line-by-line double-entry detail for one journal entry.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JournalEntryPage,
});

function JournalEntryPage() {
  const { entryId } = Route.useParams();
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const [reason, setReason] = useState("");
  const queryClient = useQueryClient();

  const entry = useQuery(journalEntryQuery(orgId, entryId));
  const data = entry.data;
  const lines = data?.journal_entry_lines ?? [];
  const totalDebit = lines.reduce((sum, l) => sum + Number(l.debit), 0);
  const totalCredit = lines.reduce((sum, l) => sum + Number(l.credit), 0);

  const isManual = !data?.source_type || data.source_type === "manual";
  const canReverse =
    !!orgId &&
    can(membership, "accounting.post") &&
    data?.status === "posted" &&
    !data.reversed_by_entry_id &&
    isManual;

  const reversal = useMutation({
    mutationFn: () => reverseJournal({ orgId: orgId!, entryId, ...(reason ? { reason } : {}) }),
    onSuccess: () => {
      toast.success("Entry reversed", { description: "A mirrored entry now cancels it out." });
      setReason("");
      void queryClient.invalidateQueries({ queryKey: ["journal-entry"] });
      void queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      void queryClient.invalidateQueries({ queryKey: ["trial-balance"] });
      void queryClient.invalidateQueries({ queryKey: ["ledger"] });
    },
    onError: (error: Error) =>
      toast.error("Could not reverse the entry", { description: error.message }),
  });

  return (
    <AppShell title="Journal entry">
      {entry.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !data ? (
        <p className="text-sm text-muted-foreground">This entry is not available.</p>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">{data.entry_no}</h2>
              <p className="text-sm text-muted-foreground">
                {data.entry_date} · {sourceLabel(data.source_type)}
                {data.memo ? ` · ${data.memo}` : ""}
              </p>
            </div>
            <Badge
              variant={data.status === "reversed" ? "outline" : "secondary"}
              className="ml-auto"
            >
              {JOURNAL_STATUS_LABELS[data.status]}
            </Badge>
          </div>

          {data.reversed_by_entry_id && (
            <p className="rounded-md border p-3 text-sm">
              Reversed by{" "}
              <Link
                to="/journal/$entryId"
                params={{ entryId: data.reversed_by_entry_id }}
                className="font-medium hover:underline"
              >
                the mirrored entry
              </Link>
              .
            </p>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Lines</CardTitle>
              <CardDescription>Debits equal credits by construction.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Code</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lines.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="font-mono text-xs">
                        {l.accounts?.code ?? "—"}
                      </TableCell>
                      <TableCell>{l.accounts?.name ?? "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {l.memo ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {Number(l.debit) ? money(l.debit, currency) : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {Number(l.credit) ? money(l.credit, currency) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell colSpan={3} className="font-medium">
                      Total
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {money(totalDebit, currency)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {money(totalCredit, currency)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Correction</CardTitle>
              <CardDescription>
                {isManual
                  ? "Manual entries are corrected by posting a mirrored reversal — the original stays in the book."
                  : "This entry belongs to a document. Void or cancel that document instead, so its own records stay in step."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-end gap-3">
              <div className="grid flex-1 gap-2">
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason for the reversal"
                  disabled={!canReverse}
                />
              </div>
              <Button
                variant="destructive"
                disabled={!canReverse || reversal.isPending}
                onClick={() => reversal.mutate()}
              >
                {reversal.isPending ? "Reversing…" : "Reverse entry"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
