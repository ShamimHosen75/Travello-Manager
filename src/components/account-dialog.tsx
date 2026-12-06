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
  ACCOUNT_TYPE_LABELS,
  chartAccountsQuery,
  createAccount,
  updateAccount,
  type AccountType,
  type ChartAccountRow,
} from "@/lib/accounts";

const TYPES = Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[];

export function AccountDialog({
  orgId,
  account,
  trigger,
}: {
  orgId: string;
  account?: ChartAccountRow;
  trigger?: React.ReactNode;
}) {
  const editing = !!account;
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(account?.code ?? "");
  const [name, setName] = useState(account?.name ?? "");
  const [type, setType] = useState<AccountType>(account?.type ?? "expense");
  const [parentId, setParentId] = useState(account?.parent_id ?? "");
  const queryClient = useQueryClient();
  const accounts = useQuery({ ...chartAccountsQuery(orgId), enabled: open });

  useEffect(() => {
    if (!open) return;
    setCode(account?.code ?? "");
    setName(account?.name ?? "");
    setType(account?.type ?? "expense");
    setParentId(account?.parent_id ?? "");
  }, [open, account]);

  const mutation = useMutation({
    mutationFn: () =>
      editing
        ? updateAccount({
            orgId,
            accountId: account!.id,
            name,
            ...(account!.is_system ? {} : { code }),
            ...(parentId ? { parentId } : {}),
          })
        : createAccount({ orgId, code, name, type, ...(parentId ? { parentId } : {}) }),
    onSuccess: () => {
      toast.success(editing ? "Account updated" : "Account added");
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["chart-accounts"] });
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
    onError: (error: Error) =>
      toast.error(editing ? "Could not update the account" : "Could not add the account", {
        description: error.message,
      }),
  });

  const parentOptions = (accounts.data ?? []).filter(
    (a) => a.id !== account?.id && a.type === (editing ? account!.type : type),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus className="mr-1 h-4 w-4" /> New account
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit account" : "New account"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Rename the account or move it under a different heading."
              : "Add your own account to the chart. The code has to be unique in your agency."}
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
            <Label htmlFor="ac-code">
              Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="ac-code"
              required
              value={code}
              disabled={editing && account!.is_system}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6120"
            />
            {editing && account!.is_system && (
              <p className="text-xs text-muted-foreground">Built-in accounts keep their code.</p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ac-name">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="ac-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Office rent"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ac-type">Kind</Label>
            <Select
              value={type}
              onValueChange={(v) => setType(v as AccountType)}
              disabled={editing}
            >
              <SelectTrigger id="ac-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {ACCOUNT_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {editing && (
              <p className="text-xs text-muted-foreground">
                The kind cannot change once the account exists, so past entries stay correct.
              </p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ac-parent">Sits under</Label>
            <Select
              value={parentId || "none"}
              onValueChange={(v) => setParentId(v === "none" ? "" : v)}
            >
              <SelectTrigger id="ac-parent">
                <SelectValue placeholder="Top level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Top level</SelectItem>
                {parentOptions.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.code} · {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : editing ? "Save changes" : "Add account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
