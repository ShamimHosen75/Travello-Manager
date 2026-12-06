import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/accounting")({
  head: () => ({
    meta: [
      { title: "Accounting — Travello-Manager" },
      {
        name: "description",
        content: "Chart of accounts and trial balance for your travel agency.",
      },
      { property: "og:title", content: "Accounting — Travello-Manager" },
      {
        property: "og:description",
        content: "Double-entry chart of accounts and live trial balance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountingPage,
});

function AccountingPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;

  const accounts = useQuery({
    queryKey: ["accounts", orgId],
    enabled: !!orgId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("accounts")
        .select("id, code, name, type")
        .eq("organization_id", orgId!)
        .order("code");
      if (error) throw error;
      return data;
    },
  });

  const trial = useQuery({
    queryKey: ["trial-balance", orgId],
    enabled: !!orgId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v_trial_balance")
        .select("code, name, total_debit, total_credit")
        .eq("organization_id", orgId!)
        .order("code");
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell title="Accounting">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Chart of accounts</CardTitle>
            <CardDescription>Seeded for your agency and fully extensible.</CardDescription>
          </CardHeader>
          <CardContent>
            {accounts.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Code</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead className="w-32">Type</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.data?.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-mono text-xs">{a.code}</TableCell>
                      <TableCell>{a.name}</TableCell>
                      <TableCell className="text-xs capitalize text-muted-foreground">
                        {a.type.replace(/_/g, " ")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trial balance</CardTitle>
            <CardDescription>
              Derived from posted journals only — never from stored balances.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {trial.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : trial.data && trial.data.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trial.data.map((row) => (
                    <TableRow key={row.code}>
                      <TableCell>{row.name}</TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {row.total_debit}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {row.total_credit}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground">
                No journal entries yet. Entries appear here as soon as invoices, payments and
                expenses are posted.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
