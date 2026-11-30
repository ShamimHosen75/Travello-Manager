import { supabase } from "@/integrations/supabase/client";
import type { JournalStatus } from "@/lib/journal";

export type ExpenseRow = {
  entry_id: string;
  entry_no: string;
  entry_date: string;
  memo: string | null;
  status: JournalStatus;
  expense_account_id: string;
  expense_account: string;
  paid_from: string | null;
  amount: number;
};

export function expensesQuery(orgId: string | undefined, range: { from?: string; to?: string }) {
  return {
    queryKey: ["expenses", orgId, range.from ?? "", range.to ?? ""] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<ExpenseRow[]> => {
      const { data, error } = await supabase.rpc("list_expenses", {
        _org: orgId!,
        ...(range.from ? { _from: range.from } : {}),
        ...(range.to ? { _to: range.to } : {}),
      });
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
    },
  };
}

export async function recordExpense(input: {
  orgId: string;
  expenseAccountId: string;
  financialAccountId: string;
  amount: number;
  expenseDate?: string;
  memo?: string;
}) {
  const { data, error } = await supabase.rpc("record_expense", {
    _org: input.orgId,
    _expense_account_id: input.expenseAccountId,
    _financial_account_id: input.financialAccountId,
    _amount: input.amount,
    ...(input.expenseDate ? { _expense_date: input.expenseDate } : {}),
    ...(input.memo ? { _memo: input.memo } : {}),
  });
  if (error) throw error;
  return data;
}
