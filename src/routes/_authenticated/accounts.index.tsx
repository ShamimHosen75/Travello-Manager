import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { AccountDialog } from "@/components/account-dialog";
import { FinancialAccountDialog } from "@/components/financial-account-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { can, membershipQuery } from "@/lib/org";
import {
  ACCOUNT_TYPE_LABELS,
  FINANCIAL_KIND_LABELS,
  MAPPING_GROUPS,
  accountMappingsQuery,
  chartAccountsQuery,
  orgFinancialAccountsQuery,
  setAccountMapping,
  updateAccount,
  updateFinancialAccount,
  type MappingKey,
} from "@/lib/accounts";

export const Route = createFileRoute("/_authenticated/accounts/")({
  head: () => ({
    meta: [
      { title: "Financial Accounts — Travello-Manager" },
      {
        name: "description",
        content:
          "Define your own chart of accounts and choose which account tickets, invoices and supplier bills post to.",
      },
      { property: "og:title", content: "Financial Accounts — Travello-Manager" },
      {
        property: "og:description",
        content:
          "Your chart of accounts, posting accounts and cash, bank and mobile accounts in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountsPage,
});

function AccountsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const manage = can(membership, "settings.manage");
  const queryClient = useQueryClient();

  const accounts = useQuery(chartAccountsQuery(orgId));
  const mappings = useQuery(accountMappingsQuery(orgId));
  const financial = useQuery(orgFinancialAccountsQuery(orgId));

  const mapping = new Map((mappings.data ?? []).map((m) => [m.mapping_key, m.account_id]));

  const saveMapping = useMutation({
    mutationFn: (input: { key: MappingKey; accountId: string }) =>
      setAccountMapping({ orgId: orgId!, key: input.key, accountId: input.accountId }),
    onSuccess: () => {
      toast.success("Posting account saved");
      void queryClient.invalidateQueries({ queryKey: ["account-mappings"] });
    },
    onError: (error: Error) => toast.error("Could not save it", { description: error.message }),
  });

  const toggleAccount = useMutation({
    mutationFn: (input: { accountId: string; isActive: boolean }) =>
      updateAccount({ orgId: orgId!, accountId: input.accountId, isActive: input.isActive }),
    onSuccess: () => {
      toast.success("Account updated");
      void queryClient.invalidateQueries({ queryKey: ["chart-accounts"] });
    },
    onError: (error: Error) =>
      toast.error("Could not update the account", { description: error.message }),
  });

  const toggleFinancial = useMutation({
    mutationFn: (input: { id: string; isActive: boolean }) =>
      updateFinancialAccount({
        orgId: orgId!,
        financialAccountId: input.id,
        isActive: input.isActive,
      }),
    onSuccess: () => {
      toast.success("Account updated");
      void queryClient.invalidateQueries({ queryKey: ["org-financial-accounts"] });
    },
    onError: (error: Error) =>
      toast.error("Could not update the account", { description: error.message }),
  });

  return (
    <AppShell title="Financial Accounts">
      <Tabs defaultValue="chart" className="space-y-4">
        <TabsList>
          <TabsTrigger value="chart">Chart of accounts</TabsTrigger>
          <TabsTrigger value="posting">Posting accounts</TabsTrigger>
          <TabsTrigger value="cash">Cash, bank &amp; mobile</TabsTrigger>
        </TabsList>

        <TabsContent value="chart">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Chart of accounts</CardTitle>
                <CardDescription>
                  Your own accounts sit alongside the built-in ones. Built-in accounts can be
                  renamed but not removed, so existing entries stay valid.
                </CardDescription>
              </div>
              {manage && orgId && <AccountDialog orgId={orgId} />}
            </CardHeader>
            <CardContent>
              {accounts.isLoading ? (
                <Skeleton className="h-72 w-full" />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-20">Code</TableHead>
                      <TableHead>Account</TableHead>
                      <TableHead className="w-32">Kind</TableHead>
                      <TableHead className="w-28">Status</TableHead>
                      {manage && <TableHead className="w-40 text-right">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(accounts.data ?? []).map((a) => (
                      <TableRow key={a.id} className={a.is_active ? "" : "opacity-60"}>
                        <TableCell className="font-mono text-xs">{a.code}</TableCell>
                        <TableCell>
                          {a.name}
                          {a.is_system && (
                            <Badge variant="outline" className="ml-2 text-[10px]">
                              Built-in
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {ACCOUNT_TYPE_LABELS[a.type]}
                        </TableCell>
                        <TableCell className="text-xs">
                          {a.is_active ? "Active" : "Inactive"}
                        </TableCell>
                        {manage && orgId && (
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <AccountDialog
                                orgId={orgId}
                                account={a}
                                trigger={
                                  <Button variant="ghost" size="sm">
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                }
                              />
                              {!a.is_system && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={toggleAccount.isPending}
                                  onClick={() =>
                                    toggleAccount.mutate({
                                      accountId: a.id,
                                      isActive: !a.is_active,
                                    })
                                  }
                                >
                                  {a.is_active ? "Deactivate" : "Activate"}
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="posting" className="space-y-4">
          {MAPPING_GROUPS.map((group) => (
            <Card key={group.title}>
              <CardHeader>
                <CardTitle>{group.title}</CardTitle>
                <CardDescription>{group.description}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                {group.items.map((item) => {
                  const options = (accounts.data ?? []).filter(
                    (a) => a.is_active && item.types.includes(a.type),
                  );
                  const current =
                    mapping.get(item.key) ??
                    (accounts.data ?? []).find((a) => a.code === item.fallbackCode)?.id ??
                    "";
                  return (
                    <div key={item.key} className="grid gap-2">
                      <Label htmlFor={`map-${item.key}`}>{item.label}</Label>
                      <Select
                        value={current}
                        disabled={!manage || saveMapping.isPending}
                        onValueChange={(v) => saveMapping.mutate({ key: item.key, accountId: v })}
                      >
                        <SelectTrigger id={`map-${item.key}`}>
                          <SelectValue placeholder="Pick an account" />
                        </SelectTrigger>
                        <SelectContent>
                          {options.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              {a.code} · {a.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">{item.help}</p>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
          {!manage && (
            <p className="text-sm text-muted-foreground">
              Only users who can manage settings may change these.
            </p>
          )}
        </TabsContent>

        <TabsContent value="cash">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Cash, bank and mobile accounts</CardTitle>
                <CardDescription>
                  Every receipt and payment moves money through one of these, and each is linked to
                  a ledger account.
                </CardDescription>
              </div>
              {manage && orgId && <FinancialAccountDialog orgId={orgId} />}
            </CardHeader>
            <CardContent>
              {financial.isLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : (financial.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No accounts yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead className="w-32">Kind</TableHead>
                      <TableHead>Ledger account</TableHead>
                      <TableHead className="w-28">Status</TableHead>
                      {manage && <TableHead className="w-40 text-right">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(financial.data ?? []).map((f) => (
                      <TableRow key={f.id} className={f.is_active ? "" : "opacity-60"}>
                        <TableCell>
                          {f.name}
                          {f.bank_name && (
                            <span className="block text-xs text-muted-foreground">
                              {f.bank_name}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {FINANCIAL_KIND_LABELS[f.kind]}
                        </TableCell>
                        <TableCell className="text-xs">
                          {f.accounts ? `${f.accounts.code} · ${f.accounts.name}` : "—"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {f.is_active ? "Active" : "Inactive"}
                        </TableCell>
                        {manage && orgId && (
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <FinancialAccountDialog
                                orgId={orgId}
                                financialAccount={f}
                                trigger={
                                  <Button variant="ghost" size="sm">
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                }
                              />
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={toggleFinancial.isPending}
                                onClick={() =>
                                  toggleFinancial.mutate({ id: f.id, isActive: !f.is_active })
                                }
                              >
                                {f.is_active ? "Deactivate" : "Activate"}
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
