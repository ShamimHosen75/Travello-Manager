import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FINANCIAL_KIND_LABELS,
  chartAccountsQuery,
  createFinancialAccount,
  updateFinancialAccount,
  type FinancialAccountKind,
  type FinancialAccountRow,
} from "@/lib/accounts";

const KINDS = Object.keys(FINANCIAL_KIND_LABELS) as FinancialAccountKind[];

export function FinancialAccountDialog({
  orgId,
  financialAccount,
  trigger,
}: {
  orgId: string;
  financialAccount?: FinancialAccountRow;
  trigger?: React.ReactNode;
}) {
  const editing = !!financialAccount;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(financialAccount?.name ?? "");
  const [kind, setKind] = useState<FinancialAccountKind>(financialAccount?.kind ?? "bank");
  const [accountId, setAccountId] = useState(financialAccount?.account_id ?? "");
  const [bankName, setBankName] = useState(financialAccount?.bank_name ?? "");
  const [accountNo, setAccountNo] = useState(financialAccount?.account_no ?? "");
  const queryClient = useQueryClient();
  const accounts = useQuery({ ...chartAccountsQuery(orgId), enabled: open });

  useEffect(() => {
    if (!open) return;
    setName(financialAccount?.name ?? "");
    setKind(financialAccount?.kind ?? "bank");
    setAccountId(financialAccount?.account_id ?? "");
    setBankName(financialAccount?.bank_name ?? "");
    setAccountNo(financialAccount?.account_no ?? "");
  }, [open, financialAccount]);

  const assetAccounts = (accounts.data ?? []).filter((a) => a.type === "asset" && a.is_active);

  const mutation = useMutation({
    mutationFn: () =>
      editing
        ? updateFinancialAccount({
            orgId,
            financialAccountId: financialAccount!.id,
            name,
            accountId,
            bankName,
            accountNo,
          })
        : createFinancialAccount({
            orgId,
            name,
            kind,
            accountId,
            ...(bankName ? { bankName } : {}),
            ...(accountNo ? { accountNo } : {}),
          }),
    onSuccess: () => {
      toast.success(editing ? "Account updated" : "Account added");
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["org-financial-accounts"] });
      void queryClient.invalidateQueries({ queryKey: ["financial-accounts"] });
    },
    onError: (error: Error) =>
      toast.error("Could not save the account", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline">
            <Plus className="mr-1 h-4 w-4" /> New cash or bank account
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit account" : "New cash, bank or mobile account"}</DialogTitle>
          <DialogDescription>
            These are the accounts you can pick when receiving money from a client or paying a
            supplier.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="fa-name">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="fa-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="City Bank — main"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="fa-kind">Kind</Label>
            <Select
              value={kind}
              onValueChange={(v) => setKind(v as FinancialAccountKind)}
              disabled={editing}
            >
              <SelectTrigger id="fa-kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {KINDS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {FINANCIAL_KIND_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="fa-account">
              Ledger account <span className="text-destructive">*</span>
            </Label>
            <Select value={accountId} onValueChange={setAccountId}>
              <SelectTrigger id="fa-account">
                <SelectValue placeholder="Pick an account" />
              </SelectTrigger>
              <SelectContent>
                {assetAccounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.code} · {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="fa-bank">Bank or provider</Label>
            <Input id="fa-bank" value={bankName} onChange={(e) => setBankName(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="fa-no">Account number</Label>
            <Input id="fa-no" value={accountNo} onChange={(e) => setAccountNo(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending || !accountId}>
              {mutation.isPending ? "Saving…" : editing ? "Save changes" : "Add account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
