import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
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
import { can, membershipQuery } from "@/lib/org";
import { auditLogsQuery, membersQuery } from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/admin/audit")({
  head: () => ({
    meta: [
      { title: "Audit Logs — Travello-Manager" },
      {
        name: "description",
        content: "Every recorded action in your agency workspace, with who and when.",
      },
      { property: "og:title", content: "Audit Logs — Travello-Manager" },
      { property: "og:description", content: "A dated trail of workspace actions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuditLogsPage,
});

function AuditLogsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canView = can(membership, "audit.view");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const logs = useQuery(auditLogsQuery(orgId, { search, from, to }));
  const members = useQuery(membersQuery(orgId));

  const who = (userId: string | null) =>
    members.data?.find((m) => m.user_id === userId)?.profiles?.full_name ?? "System";

  return (
    <AppShell title="Audit Logs">
      <Card>
        <CardHeader>
          <CardTitle>Audit logs</CardTitle>
          <CardDescription>
            {canView
              ? "Every recorded action, newest first. Records are written by the database and cannot be edited."
              : "Viewing the audit trail needs the audit permission."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canView && (
            <>
              <div className="flex flex-wrap items-end gap-3">
                <div className="grid gap-1">
                  <Label htmlFor="al-search">Search</Label>
                  <Input
                    id="al-search"
                    className="w-56"
                    placeholder="Action or record type"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="al-from">From</Label>
                  <Input
                    id="al-from"
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="al-to">To</Label>
                  <Input
                    id="al-to"
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </div>
              </div>

              {logs.isLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : logs.data && logs.data.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>When</TableHead>
                        <TableHead>Who</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Record</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.data.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {new Date(row.created_at).toLocaleString()}
                          </TableCell>
                          <TableCell>{who(row.user_id)}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{row.action}</Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {row.entity_type ?? "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Nothing recorded for these filters.</p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
