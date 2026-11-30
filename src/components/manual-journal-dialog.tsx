import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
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
import { money } from "@/lib/clients";
import { accountsQuery, createManualJournal } from "@/lib/journal";
import { localDateISO } from "@/lib/utils";

type Draft = { account_id: string; debit: string; credit: string; memo: string };

const emptyLine: Draft = { account_id: "", debit: "", credit: "", memo: "" };

export function ManualJournalDialog({ orgId, currency }: { orgId: string; currency: string }) {
  const [open, setOpen] = useState(false);
  const [entryDate, setEntryDate] = useState(() => localDateISO());
  const [memo, setMemo] = useState("");
  const [lines, setLines] = useState<Draft[]>([{ ...emptyLine }, { ...emptyLine }]);
  const queryClient = useQueryClient();

  const accounts = useQuery({ ...accountsQuery(orgId), enabled: open });

  const totalDebit = lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
  const totalCredit = lines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);
  const balanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.005;

  function update(index: number, patch: Partial<Draft>) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  function reset() {
    setLines([{ ...emptyLine }, { ...emptyLine }]);
    setMemo("");
  }

  const mutation = useMutation({
    mutationFn: () => {
      const filled = lines.filter((l) => l.account_id && (Number(l.debit) || Number(l.credit)));
      if (filled.length < 2) throw new Error("A journal needs at least two lines with amounts.");
      if (!balanced) throw new Error("Debit and credit totals must match.");
      return createManualJournal({
        orgId,
        entryDate,
        ...(memo ? { memo } : {}),
        lines: filled.map((l) => ({
          account_id: l.account_id,
          debit: Number(l.debit) || 0,
          credit: Number(l.credit) || 0,
          ...(l.memo ? { memo: l.memo } : {}),
        })),
      });
    },
    onSuccess: () => {
      toast.success("Journal entry posted");
      reset();
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      void queryClient.invalidateQueries({ queryKey: ["trial-balance"] });
      void queryClient.invalidateQueries({ queryKey: ["ledger"] });
    },
    onError: (error: Error) =>
      toast.error("Could not post the entry", { description: error.message }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>New journal entry</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Post a journal entry</DialogTitle>
          <DialogDescription>
            Each line is either a debit or a credit. Totals must match before the entry can be
            posted.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="mj-date">Date</Label>
              <Input
                id="mj-date"
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="mj-memo">Description</Label>
              <Input
                id="mj-memo"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="Why this entry exists"
              />
            </div>
          </div>

          <div className="space-y-3">
            {lines.map((line, index) => (
              <div key={index} className="grid gap-2 rounded-md border p-3 sm:grid-cols-12">
                <div className="grid gap-1 sm:col-span-5">
                  <Label className="text-xs">Account</Label>
                  <Select
                    value={line.account_id}
                    onValueChange={(v) => update(index, { account_id: v })}
                  >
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
                <div className="grid gap-1 sm:col-span-2">
                  <Label className="text-xs">Debit</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.debit}
                    onChange={(e) => update(index, { debit: e.target.value, credit: "" })}
                  />
                </div>
                <div className="grid gap-1 sm:col-span-2">
                  <Label className="text-xs">Credit</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.credit}
                    onChange={(e) => update(index, { credit: e.target.value, debit: "" })}
                  />
                </div>
                <div className="grid gap-1 sm:col-span-2">
                  <Label className="text-xs">Note</Label>
                  <Input
                    value={line.memo}
                    onChange={(e) => update(index, { memo: e.target.value })}
                  />
                </div>
                <div className="flex items-end sm:col-span-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove line"
                    disabled={lines.length <= 2}
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== index))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLines((prev) => [...prev, { ...emptyLine }])}
            >
              <Plus className="mr-1 h-4 w-4" /> Add line
            </Button>
          </div>

          <div className="rounded-md bg-muted p-3 text-sm">
            Debit <strong>{money(totalDebit, currency)}</strong> · Credit{" "}
            <strong>{money(totalCredit, currency)}</strong>
            {!balanced && <span className="ml-2 text-destructive">Totals do not match yet.</span>}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !balanced}>
            {mutation.isPending ? "Posting…" : "Post entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
