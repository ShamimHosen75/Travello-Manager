import { supabase } from "@/integrations/supabase/client";
import type { AccountType } from "@/lib/accounts";

/* ------------------------------------------------------------------ */
/* Pure calculations (unit-tested in reports.test.ts)                  */
/* ------------------------------------------------------------------ */

export type LedgerLine = {
  account_id: string;
  account_code: string;
  account_name: string;
  account_type: AccountType;
  entry_date: string;
  debit: number;
  credit: number;
};

export type StatementRow = { account_id: string; code: string; name: string; amount: number };
export type StatementSection = { title: string; rows: StatementRow[]; total: number };

/** Natural sign per account type: debit-normal types are debit minus credit. */
function signedAmount(type: AccountType, debit: number, credit: number) {
  return type === "asset" || type === "expense" || type === "cost_of_sales"
    ? debit - credit
    : credit - debit;
}

function section(title: string, lines: LedgerLine[], type: AccountType): StatementSection {
  const byAccount = new Map<string, StatementRow>();
  for (const l of lines) {
    if (l.account_type !== type) continue;
    const row = byAccount.get(l.account_id) ?? {
      account_id: l.account_id,
      code: l.account_code,
      name: l.account_name,
      amount: 0,
    };
    row.amount += signedAmount(type, Number(l.debit), Number(l.credit));
    byAccount.set(l.account_id, row);
  }
  const rows = [...byAccount.values()]
    .filter((r) => Math.abs(r.amount) > 0.004)
    .sort((a, b) => a.code.localeCompare(b.code));
  return { title, rows, total: round(rows.reduce((s, r) => s + r.amount, 0)) };
}

export function round(n: number) {
  return Math.round(n * 100) / 100;
}

export type ProfitAndLoss = {
  revenue: StatementSection;
  costOfSales: StatementSection;
  expenses: StatementSection;
  grossProfit: number;
  netProfit: number;
  margin: number | null;
};

export function buildProfitAndLoss(lines: LedgerLine[], from: string, to: string): ProfitAndLoss {
  const inPeriod = lines.filter((l) => l.entry_date >= from && l.entry_date <= to);
  const revenue = section("Sales", inPeriod, "revenue");
  const costOfSales = section("Cost of sales", inPeriod, "cost_of_sales");
  const expenses = section("Operating expenses", inPeriod, "expense");
  const grossProfit = round(revenue.total - costOfSales.total);
  const netProfit = round(grossProfit - expenses.total);
  return {
    revenue,
    costOfSales,
    expenses,
    grossProfit,
    netProfit,
    margin: revenue.total ? (netProfit / revenue.total) * 100 : null,
  };
}

export type BalanceSheet = {
  assets: StatementSection;
  liabilities: StatementSection;
  equity: StatementSection;
  currentEarnings: number;
  totalLiabilitiesAndEquity: number;
  difference: number;
};

export function buildBalanceSheet(lines: LedgerLine[], asOf: string): BalanceSheet {
  const upTo = lines.filter((l) => l.entry_date <= asOf);
  const assets = section("Assets", upTo, "asset");
  const liabilities = section("Liabilities", upTo, "liability");
  const equity = section("Equity", upTo, "equity");
  const pnl = buildProfitAndLoss(upTo, "0000-01-01", asOf);
  const currentEarnings = pnl.netProfit;
  const totalLiabilitiesAndEquity = round(liabilities.total + equity.total + currentEarnings);
  return {
    assets,
    liabilities,
    equity,
    currentEarnings,
    totalLiabilitiesAndEquity,
    difference: round(assets.total - totalLiabilitiesAndEquity),
  };
}

export type OpenDocument = {
  id: string;
  party_id: string;
  party_name: string;
  doc_no: string;
  doc_date: string;
  due_date: string | null;
  balance: number;
};

export const AGEING_BUCKETS = ["current", "d1_30", "d31_60", "d61_90", "d90_plus"] as const;
export type AgeingBucket = (typeof AGEING_BUCKETS)[number];

export const AGEING_LABELS: Record<AgeingBucket, string> = {
  current: "Not yet due",
  d1_30: "1–30 days",
  d31_60: "31–60 days",
  d61_90: "61–90 days",
  d90_plus: "Over 90 days",
};

function daysBetween(fromISO: string, toISO: string) {
  const a = Date.UTC(+fromISO.slice(0, 4), +fromISO.slice(5, 7) - 1, +fromISO.slice(8, 10));
  const b = Date.UTC(+toISO.slice(0, 4), +toISO.slice(5, 7) - 1, +toISO.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

/** Days past due. A document with no due date is due on its own date. */
export function daysOverdue(doc: Pick<OpenDocument, "doc_date" | "due_date">, asOf: string) {
  return daysBetween(doc.due_date ?? doc.doc_date, asOf);
}

export function bucketFor(daysPastDue: number): AgeingBucket {
  if (daysPastDue <= 0) return "current";
  if (daysPastDue <= 30) return "d1_30";
  if (daysPastDue <= 60) return "d31_60";
  if (daysPastDue <= 90) return "d61_90";
  return "d90_plus";
}

export type AgeingRow = {
  party_id: string;
  party_name: string;
  documents: number;
  total: number;
} & Record<AgeingBucket, number>;

export function buildAgeing(docs: OpenDocument[], asOf: string) {
  const parties = new Map<string, AgeingRow>();
  const totals = Object.fromEntries(AGEING_BUCKETS.map((b) => [b, 0])) as Record<
    AgeingBucket,
    number
  >;
  for (const d of docs) {
    const bucket = bucketFor(daysOverdue(d, asOf));
    const row =
      parties.get(d.party_id) ??
      ({
        party_id: d.party_id,
        party_name: d.party_name,
        documents: 0,
        total: 0,
        current: 0,
        d1_30: 0,
        d31_60: 0,
        d61_90: 0,
        d90_plus: 0,
      } satisfies AgeingRow);
    row[bucket] = round(row[bucket] + d.balance);
    row.total = round(row.total + d.balance);
    row.documents += 1;
    totals[bucket] = round(totals[bucket] + d.balance);
    parties.set(d.party_id, row);
  }
  const rows = [...parties.values()].sort((a, b) => b.total - a.total);
  const grandTotal = round(rows.reduce((s, r) => s + r.total, 0));
  const overdue = round(grandTotal - totals.current);
  return { rows, totals, grandTotal, overdue };
}

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */

const PAGE = 1000;
const MAX_ROWS = 50_000;

/** Posted journal lines up to a date, read in pages. */
export function journalLinesQuery(orgId: string | undefined, to: string) {
  return {
    queryKey: ["report-journal-lines", orgId, to] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<LedgerLine[]> => {
      const all: LedgerLine[] = [];
      for (let start = 0; start < MAX_ROWS; start += PAGE) {
        const { data, error } = await supabase
          .from("v_journal_lines")
          .select("account_id, account_code, account_name, account_type, entry_date, debit, credit")
          .eq("organization_id", orgId!)
          .in("status", ["posted", "reversed"])
          .lte("entry_date", to)
          .order("entry_date", { ascending: true })
          .order("line_id", { ascending: true })
          .range(start, start + PAGE - 1);
        if (error) throw error;
        all.push(...((data ?? []) as unknown as LedgerLine[]));
        if (!data || data.length < PAGE) break;
      }
      return all;
    },
  };
}

async function namesById(table: "clients" | "suppliers", ids: string[]) {
  if (ids.length === 0) return new Map<string, string>();
  const { data, error } = await supabase.from(table).select("id, name").in("id", ids);
  if (error) throw error;
  return new Map((data ?? []).map((r) => [r.id as string, r.name as string]));
}

export function receivablesQuery(orgId: string | undefined) {
  return {
    queryKey: ["report-receivables", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<OpenDocument[]> => {
      const { data, error } = await supabase
        .from("v_invoice_balances")
        .select("invoice_id, invoice_no, invoice_date, due_date, balance, client_id")
        .eq("organization_id", orgId!)
        .eq("status", "posted")
        .gt("balance", 0)
        .limit(5000);
      if (error) throw error;
      const rows = data ?? [];
      const names = await namesById("clients", [...new Set(rows.map((r) => r.client_id!))]);
      return rows.map((r) => ({
        id: r.invoice_id!,
        party_id: r.client_id!,
        party_name: names.get(r.client_id!) ?? "Unknown client",
        doc_no: r.invoice_no!,
        doc_date: r.invoice_date!,
        due_date: r.due_date,
        balance: Number(r.balance),
      }));
    },
  };
}

export function payablesQuery(orgId: string | undefined) {
  return {
    queryKey: ["report-payables", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<OpenDocument[]> => {
      const { data, error } = await supabase
        .from("v_supplier_bill_balances")
        .select("bill_id, bill_no, bill_date, due_date, balance, supplier_id")
        .eq("organization_id", orgId!)
        .eq("status", "posted")
        .gt("balance", 0)
        .limit(5000);
      if (error) throw error;
      const rows = data ?? [];
      const names = await namesById("suppliers", [...new Set(rows.map((r) => r.supplier_id!))]);
      return rows.map((r) => ({
        id: r.bill_id!,
        party_id: r.supplier_id!,
        party_name: names.get(r.supplier_id!) ?? "Unknown supplier",
        doc_no: r.bill_no!,
        doc_date: r.bill_date!,
        due_date: r.due_date,
        balance: Number(r.balance),
      }));
    },
  };
}

/* ------------------------------------------------------------------ */
/* Periods                                                             */
/* ------------------------------------------------------------------ */

export type Period = { from: string; to: string };

function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function presetPeriod(
  preset: "this_month" | "last_month" | "this_quarter" | "this_year" | "last_year",
  now = new Date(),
): Period {
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (preset) {
    case "this_month":
      return { from: iso(new Date(y, m, 1)), to: iso(new Date(y, m + 1, 0)) };
    case "last_month":
      return { from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) };
    case "this_quarter": {
      const q = Math.floor(m / 3) * 3;
      return { from: iso(new Date(y, q, 1)), to: iso(new Date(y, q + 3, 0)) };
    }
    case "this_year":
      return { from: iso(new Date(y, 0, 1)), to: iso(new Date(y, 11, 31)) };
    case "last_year":
      return { from: iso(new Date(y - 1, 0, 1)), to: iso(new Date(y - 1, 11, 31)) };
  }
}
