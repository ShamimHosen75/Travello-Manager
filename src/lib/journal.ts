import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export type JournalStatus = "draft" | "posted" | "reversed";

export const JOURNAL_STATUS_LABELS: Record<JournalStatus, string> = {
  draft: "Draft",
  posted: "Posted",
  reversed: "Reversed",
};

export const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual entry",
  reversal: "Reversal",
  invoice: "Invoice",
  invoice_void: "Invoice void",
  supplier_bill: "Supplier bill",
  supplier_bill_void: "Supplier bill void",
  client_payment: "Client payment",
  supplier_payment: "Supplier payment",
  client_opening: "Client opening balance",
  client_opening_balance: "Client opening balance",
  supplier_opening: "Supplier opening balance",
  supplier_opening_balance: "Supplier opening balance",
  expense: "Expense",
  ticket: "Ticket",
  visa: "Visa",
  package: "Package",
};

export function sourceLabel(source: string | null) {
  if (!source) return "Manual entry";
  return SOURCE_LABELS[source] ?? source.replace(/_/g, " ");
}

export type JournalEntryRow = {
  id: string;
  entry_no: string;
  entry_date: string;
  memo: string | null;
  source_type: string | null;
  source_id: string | null;
  status: JournalStatus;
  reversed_by_entry_id: string | null;
  journal_entry_lines: { debit: number; credit: number }[] | null;
};

export type JournalLineRow = {
  line_id: string;
  entry_id: string;
  entry_no: string;
  entry_date: string;
  memo: string | null;
  source_type: string | null;
  status: JournalStatus;
  account_id: string;
  account_code: string;
  account_name: string;
  account_type: string;
  debit: number;
  credit: number;
  line_memo: string | null;
};

export type AccountRow = {
  id: string;
  code: string;
  name: string;
  type: string;
};

export function entryTotal(entry: JournalEntryRow) {
  return (entry.journal_entry_lines ?? []).reduce((sum, l) => sum + Number(l.debit), 0);
}

export function accountsQuery(orgId: string | undefined) {
  return {
    queryKey: ["accounts", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<AccountRow[]> => {
      const { data, error } = await supabase
        .from("accounts")
        .select("id, code, name, type")
        .eq("organization_id", orgId!)
        .eq("is_active", true)
        .order("code");
      if (error) throw error;
      return data as AccountRow[];
    },
  };
}

export function journalEntriesQuery(
  orgId: string | undefined,
  filters: { from?: string; to?: string; status?: JournalStatus | "all" } = {},
) {
  return {
    queryKey: [
      "journal-entries",
      orgId,
      filters.from ?? "",
      filters.to ?? "",
      filters.status ?? "all",
    ] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<JournalEntryRow[]> => {
      let query = supabase
        .from("journal_entries")
        .select(
          "id, entry_no, entry_date, memo, source_type, source_id, status, reversed_by_entry_id, journal_entry_lines(debit, credit)",
        )
        .eq("organization_id", orgId!)
        .order("entry_date", { ascending: false })
        .order("entry_no", { ascending: false })
        .limit(300);
      if (filters.from) query = query.gte("entry_date", filters.from);
      if (filters.to) query = query.lte("entry_date", filters.to);
      if (filters.status && filters.status !== "all") query = query.eq("status", filters.status);
      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as JournalEntryRow[];
    },
  };
}

export function journalEntryQuery(orgId: string | undefined, entryId: string) {
  return {
    queryKey: ["journal-entry", orgId, entryId] as const,
    enabled: !!orgId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select(
          "id, entry_no, entry_date, memo, source_type, source_id, status, reversed_by_entry_id, posted_at, journal_entry_lines(id, debit, credit, memo, party_type, party_id, accounts(id, code, name, type))",
        )
        .eq("organization_id", orgId!)
        .eq("id", entryId)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as {
        id: string;
        entry_no: string;
        entry_date: string;
        memo: string | null;
        source_type: string | null;
        source_id: string | null;
        status: JournalStatus;
        reversed_by_entry_id: string | null;
        posted_at: string | null;
        journal_entry_lines: {
          id: string;
          debit: number;
          credit: number;
          memo: string | null;
          party_type: string | null;
          party_id: string | null;
          accounts: { id: string; code: string; name: string; type: string } | null;
        }[];
      } | null;
    },
  };
}

export function ledgerQuery(
  orgId: string | undefined,
  accountId: string | undefined,
  filters: { from?: string; to?: string } = {},
) {
  return {
    queryKey: ["ledger", orgId, accountId, filters.from ?? "", filters.to ?? ""] as const,
    enabled: !!orgId && !!accountId,
    queryFn: async (): Promise<JournalLineRow[]> => {
      let query = supabase
        .from("v_journal_lines")
        .select(
          "line_id, entry_id, entry_no, entry_date, memo, source_type, status, account_id, account_code, account_name, account_type, debit, credit, line_memo",
        )
        .eq("organization_id", orgId!)
        .eq("account_id", accountId!)
        .in("status", ["posted", "reversed"])
        .order("entry_date", { ascending: true })
        .order("entry_no", { ascending: true })
        .limit(1000);
      if (filters.to) query = query.lte("entry_date", filters.to);
      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as JournalLineRow[];
    },
  };
}

export type ManualLineInput = {
  account_id: string;
  debit: number;
  credit: number;
  memo?: string;
};

export async function createManualJournal(input: {
  orgId: string;
  entryDate: string;
  memo?: string;
  lines: ManualLineInput[];
}) {
  const { data, error } = await supabase.rpc("create_manual_journal", {
    _org: input.orgId,
    _entry_date: input.entryDate,
    _lines: input.lines as unknown as Json,
    _memo: input.memo ?? "",
  });
  if (error) throw error;
  return data as string;
}

export async function reverseJournal(input: { orgId: string; entryId: string; reason?: string }) {
  const { data, error } = await supabase.rpc("reverse_journal", {
    _org: input.orgId,
    _entry_id: input.entryId,
    ...(input.reason ? { _reason: input.reason } : {}),
  });
  if (error) throw error;
  return data as string;
}
