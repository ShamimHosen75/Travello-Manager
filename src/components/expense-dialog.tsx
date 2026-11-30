import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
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
import { chartAccountsQuery } from "@/lib/accounts";
import { recordExpense } from "@/lib/expenses";
import { financialAccountsQuery } from "@/lib/suppliers";
import { localDateISO } from "@/lib/utils";

export function ExpenseDialog({ orgId }: { orgId: string }) {
  const [open, setOpen] = useState(false);
  const [accountId, setAccountId] = useState("");
  const [paidFrom, setPaidFrom] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => localDateISO());
  const [memo, setMemo] = useState("");
  const queryClient = useQueryClient();

  const accounts = useQuery({ ...chartAccountsQuery(orgId), enabled: open });
  const wallets = useQuery({ ...financialAccountsQuery(orgId), enabled: open });
  const expenseAccounts = (accounts.data ?? []).filter(
    (a) => a.is_active && (a.type === "expense" || a.type === "cost_of_sales"),
  );

  const mutation = useMutation({
    mutationFn: () => {
      if (!accountId) throw new Error("Choose what the money was spent on.");
      if (!paidFrom) throw new Error("Choose the account it was paid from.");
      if (!(Number(amount) > 0)) throw new Error("Enter the amount paid.");
      return recordExpense({
        orgId,
        expenseAccountId: accountId,
        financialAccountId: paidFrom,
        amount: Number(amount),
        expenseDate: date,
        memo: memo.trim(),
      });
    },
    onSuccess: () => {
      toast.success("Expense recorded", { description: "It is posted to your books." });
      setOpen(false);
      setAmount("");
      setMemo("");
      void queryClient.invalidateQueries({ queryKey: ["expenses"] });
      void queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
    },
    onError: (error: Error) =>
      toast.error("Could not record the expense", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-1 h-4 w-4" /> Record expense
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record an expense</DialogTitle>
          <DialogDescription>
            Rent, salaries, utilities and other running costs paid from cash, bank or mobile.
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
            <Label htmlFor="ex-account">Expense type</Label>
            <Select value={accountId} onValueChange={setAccountId}>
              <SelectTrigger id="ex-account">
                <SelectValue placeholder="Choose an expense account" />
              </SelectTrigger>
              <SelectContent>
                {expenseAccounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.code} · {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="ex-amount">Amount</Label>
              <Input
                id="ex-amount"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ex-date">Date paid</Label>
              <Input
                id="ex-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ex-paid-from">Paid from</Label>
            <Select value={paidFrom} onValueChange={setPaidFrom}>
              <SelectTrigger id="ex-paid-from">
                <SelectValue placeholder="Cash, bank or mobile account" />
              </SelectTrigger>
              <SelectContent>
                {(wallets.data ?? []).map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ex-memo">Description</Label>
            <Input
              id="ex-memo"
              placeholder="November office rent"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Record expense"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
