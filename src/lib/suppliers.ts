import { supabase } from "@/integrations/supabase/client";
import type { PartyStatementRow } from "@/lib/clients";

export type SupplierType =
  "airline" | "gds" | "visa" | "hotel" | "tour_operator" | "transport" | "other";
export type DocStatus = "draft" | "posted" | "void" | "cancelled";
export type SettlementStatus = "unpaid" | "partial" | "paid";
export type PaymentMethod = "cash" | "bank" | "mobile" | "card" | "cheque" | "gateway";
export type BillItemType = "ticket" | "visa" | "package" | "other";

export type SupplierRow = {
  id: string;
  supplier_code: string;
  type: SupplierType;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  country: string | null;
  opening_balance: number;
  credit_limit: number;
  status: "active" | "inactive" | "blocked";
  created_at: string;
};

export type SupplierBillRow = {
  id: string;
  bill_no: string;
  supplier_id: string;
  bill_date: string;
  due_date: string | null;
  reference: string | null;
  subtotal: number;
  discount: number;
  tax: number;
  grand_total: number;
  status: DocStatus;
  payment_status: SettlementStatus;
  notes: string | null;
  suppliers?: { name: string; supplier_code: string } | null;
};

export type BillBalanceRow = {
  bill_id: string;
  bill_no: string;
  bill_date: string;
  due_date: string | null;
  grand_total: number;
  paid: number;
  balance: number;
  status: DocStatus;
  payment_status: SettlementStatus;
};

export type SupplierBillItemRow = {
  id: string;
  item_type: BillItemType;
  ref_table: string | null;
  ref_id: string | null;
  description: string;
  qty: number;
  unit_cost: number;
  total: number;
};

export type SupplierPaymentRow = {
  id: string;
  payment_no: string;
  supplier_id: string;
  amount: number;
  paid_at: string;
  method: PaymentMethod;
  reference: string | null;
  notes: string | null;
  status: DocStatus;
  financial_accounts?: { name: string } | null;
};

export type UnbilledTicketRow = {
  id: string;
  ticket_no: string;
  pnr: string | null;
  airline_name: string | null;
  origin: string | null;
  destination: string | null;
  issue_date: string;
  supplier_cost: number;
  status: string;
};

export type FinancialAccountRow = {
  id: string;
  name: string;
  kind: "cash" | "bank" | "mobile";
};

export const SUPPLIER_TYPE_LABELS: Record<SupplierType, string> = {
  airline: "Airline",
  gds: "GDS",
  visa: "Visa",
  hotel: "Hotel",
  tour_operator: "Tour operator",
  transport: "Transport",
  other: "Other",
};

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  bank: "Bank transfer",
  mobile: "Mobile banking",
  card: "Card",
  cheque: "Cheque",
  gateway: "Online gateway",
};

export const BILL_STATUS_LABELS: Record<DocStatus, string> = {
  draft: "Draft",
  posted: "Posted",
  void: "Void",
  cancelled: "Cancelled",
};

export const SETTLEMENT_LABELS: Record<SettlementStatus, string> = {
  unpaid: "Unpaid",
  partial: "Partly paid",
  paid: "Paid",
};

const SUPPLIER_COLUMNS =
  "id, supplier_code, type, name, contact_person, phone, email, country, opening_balance, credit_limit, status, created_at";
const BILL_COLUMNS =
  "id, bill_no, supplier_id, bill_date, due_date, reference, subtotal, discount, tax, grand_total, status, payment_status, notes";

export function suppliersQuery(orgId: string | undefined, search: string) {
  return {
    queryKey: ["suppliers", orgId, search] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<SupplierRow[]> => {
      let q = supabase
        .from("suppliers")
        .select(SUPPLIER_COLUMNS)
        .eq("organization_id", orgId!)
        .order("name")
        .limit(200);
      const term = search.trim();
      if (term) {
        q = q.or(
          `name.ilike.%${term}%,supplier_code.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%,contact_person.ilike.%${term}%`,
        );
      }
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as SupplierRow[];
    },
  };
}

export function payablesQuery(orgId: string | undefined) {
  return {
    queryKey: ["supplier-payables", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase
        .from("v_supplier_payables")
        .select("supplier_id, payable")
        .eq("organization_id", orgId!);
      if (error) throw error;
      const map: Record<string, number> = {};
      for (const row of data ?? []) {
        if (row.supplier_id) map[row.supplier_id] = Number(row.payable ?? 0);
      }
      return map;
    },
  };
}

export function supplierQuery(orgId: string | undefined, supplierId: string) {
  return {
    queryKey: ["supplier", orgId, supplierId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<SupplierRow | null> => {
      const { data, error } = await supabase
        .from("suppliers")
        .select(SUPPLIER_COLUMNS)
        .eq("organization_id", orgId!)
        .eq("id", supplierId)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as SupplierRow | null;
    },
  };
}

export function supplierBillsQuery(orgId: string | undefined, supplierId?: string) {
  return {
    queryKey: ["supplier-bills", orgId, supplierId ?? "all"] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<SupplierBillRow[]> => {
      let q = supabase
        .from("supplier_bills")
        .select(`${BILL_COLUMNS}, suppliers!inner(name, supplier_code)`)
        .eq("organization_id", orgId!)
        .order("bill_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100);
      if (supplierId) q = q.eq("supplier_id", supplierId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as SupplierBillRow[];
    },
  };
}

export function billBalancesQuery(orgId: string | undefined, supplierId?: string) {
  return {
    queryKey: ["bill-balances", orgId, supplierId ?? "all"] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<BillBalanceRow[]> => {
      let q = supabase
        .from("v_supplier_bill_balances")
        .select(
          "bill_id, bill_no, bill_date, due_date, grand_total, paid, balance, status, payment_status",
        )
        .eq("organization_id", orgId!)
        .order("bill_date", { ascending: false });
      if (supplierId) q = q.eq("supplier_id", supplierId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as BillBalanceRow[];
    },
  };
}

export function billItemsQuery(orgId: string | undefined, billId: string) {
  return {
    queryKey: ["bill-items", orgId, billId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<SupplierBillItemRow[]> => {
      const { data, error } = await supabase
        .from("supplier_bill_items")
        .select("id, item_type, ref_table, ref_id, description, qty, unit_cost, total")
        .eq("organization_id", orgId!)
        .eq("bill_id", billId)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as SupplierBillItemRow[];
    },
  };
}

export function supplierPaymentsQuery(orgId: string | undefined, supplierId?: string) {
  return {
    queryKey: ["supplier-payments", orgId, supplierId ?? "all"] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<SupplierPaymentRow[]> => {
      let q = supabase
        .from("supplier_payments")
        .select(
          "id, payment_no, supplier_id, amount, paid_at, method, reference, notes, status, financial_accounts(name)",
        )
        .eq("organization_id", orgId!)
        .order("paid_at", { ascending: false })
        .limit(100);
      if (supplierId) q = q.eq("supplier_id", supplierId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as SupplierPaymentRow[];
    },
  };
}

export function unbilledTicketsQuery(orgId: string | undefined) {
  return {
    queryKey: ["unbilled-tickets", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<UnbilledTicketRow[]> => {
      const { data, error } = await supabase
        .from("tickets")
        .select(
          "id, ticket_no, pnr, airline_name, origin, destination, issue_date, supplier_cost, status",
        )
        .eq("organization_id", orgId!)
        .is("supplier_bill_id", null)
        .not("status", "in", "(void,cancelled)")
        .order("issue_date", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as UnbilledTicketRow[];
    },
  };
}

export function financialAccountsQuery(orgId: string | undefined) {
  return {
    queryKey: ["financial-accounts", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<FinancialAccountRow[]> => {
      const { data, error } = await supabase
        .from("financial_accounts")
        .select("id, name, kind")
        .eq("organization_id", orgId!)
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return (data ?? []) as FinancialAccountRow[];
    },
  };
}

export async function createSupplier(input: {
  orgId: string;
  name: string;
  type: SupplierType;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  country?: string;
  openingBalance?: number;
  creditLimit?: number;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("create_supplier", {
    _org: input.orgId,
    _name: input.name,
    _type: input.type,
    _opening_balance: input.openingBalance ?? 0,
    _credit_limit: input.creditLimit ?? 0,
    ...(input.contactPerson ? { _contact_person: input.contactPerson } : {}),
    ...(input.phone ? { _phone: input.phone } : {}),
    ...(input.email ? { _email: input.email } : {}),
    ...(input.address ? { _address: input.address } : {}),
    ...(input.country ? { _country: input.country } : {}),
    ...(input.notes ? { _notes: input.notes } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function createBillFromTickets(input: {
  orgId: string;
  supplierId: string;
  ticketIds: string[];
  billDate?: string;
  dueDate?: string;
  reference?: string;
}) {
  const { data, error } = await supabase.rpc("create_supplier_bill_from_tickets", {
    _org: input.orgId,
    _supplier_id: input.supplierId,
    _ticket_ids: input.ticketIds,
    ...(input.billDate ? { _bill_date: input.billDate } : {}),
    ...(input.dueDate ? { _due_date: input.dueDate } : {}),
    ...(input.reference ? { _reference: input.reference } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function createSupplierBill(input: {
  orgId: string;
  supplierId: string;
  items: { description: string; qty: number; unit_cost: number; item_type: BillItemType }[];
  billDate?: string;
  dueDate?: string;
  reference?: string;
  discount?: number;
  tax?: number;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("create_supplier_bill", {
    _org: input.orgId,
    _supplier_id: input.supplierId,
    _items: input.items,
    _discount: input.discount ?? 0,
    _tax: input.tax ?? 0,
    ...(input.billDate ? { _bill_date: input.billDate } : {}),
    ...(input.dueDate ? { _due_date: input.dueDate } : {}),
    ...(input.reference ? { _reference: input.reference } : {}),
    ...(input.notes ? { _notes: input.notes } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function postSupplierBill(orgId: string, billId: string) {
  const { data, error } = await supabase.rpc("post_supplier_bill", {
    _org: orgId,
    _bill_id: billId,
  });
  if (error) throw error;
  return data as string;
}

export async function voidSupplierBill(orgId: string, billId: string, reason?: string) {
  const { data, error } = await supabase.rpc("void_supplier_bill", {
    _org: orgId,
    _bill_id: billId,
    ...(reason ? { _reason: reason } : {}),
  });
  if (error) throw error;
  return data as string | null;
}

export async function createSupplierPayment(input: {
  orgId: string;
  supplierId: string;
  amount: number;
  financialAccountId: string;
  allocations: { bill_id: string; amount: number }[];
  paidAt?: string;
  method?: PaymentMethod;
  reference?: string;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("create_supplier_payment", {
    _org: input.orgId,
    _supplier_id: input.supplierId,
    _amount: input.amount,
    _financial_account_id: input.financialAccountId,
    _allocations: input.allocations,
    _method: input.method ?? "cash",
    ...(input.paidAt ? { _paid_at: input.paidAt } : {}),
    ...(input.reference ? { _reference: input.reference } : {}),
    ...(input.notes ? { _notes: input.notes } : {}),
  });
  if (error) throw error;
  return data as string;
}

export type SupplierLedgerRow = {
  supplier_id: string;
  supplier_code: string;
  name: string;
  type: SupplierType;
  status: SupplierRow["status"];
  credit_limit: number;
  billed: number;
  bill_count: number;
  paid: number;
  payment_count: number;
  credit: number;
  due: number;
  balance: number;
};

export function supplierLedgerQuery(orgId: string | undefined, search: string) {
  return {
    queryKey: ["supplier-ledger", orgId, search] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<SupplierLedgerRow[]> => {
      let q = supabase
        .from("v_supplier_ledger")
        .select(
          "supplier_id, supplier_code, name, type, status, credit_limit, billed, bill_count, paid, payment_count, credit, due, balance",
        )
        .eq("organization_id", orgId!)
        .order("name")
        .limit(300);
      const term = search.trim();
      if (term) q = q.or(`name.ilike.%${term}%,supplier_code.ilike.%${term}%`);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as SupplierLedgerRow[];
    },
  };
}

export function supplierStatementQuery(orgId: string | undefined, supplierId: string | undefined) {
  return {
    queryKey: ["supplier-statement", orgId, supplierId] as const,
    enabled: !!orgId && !!supplierId,
    queryFn: async (): Promise<PartyStatementRow[]> => {
      const { data, error } = await supabase
        .from("v_supplier_statement")
        .select(
          "entry_id, entry_no, entry_date, memo, source_type, status, account_code, account_name, debit, credit, amount",
        )
        .eq("organization_id", orgId!)
        .eq("supplier_id", supplierId!)
        .order("entry_date")
        .order("entry_no")
        .limit(500);
      if (error) throw error;
      return (data ?? []) as unknown as PartyStatementRow[];
    },
  };
}
