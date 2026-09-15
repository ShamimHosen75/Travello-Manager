import { supabase } from "@/integrations/supabase/client";
import type { DocStatus, PaymentMethod, SettlementStatus } from "@/lib/suppliers";

export type InvoiceItemType = "ticket" | "visa" | "package" | "other";

export type InvoiceRow = {
  id: string;
  invoice_no: string;
  client_id: string;
  invoice_date: string;
  due_date: string | null;
  reference: string | null;
  subtotal: number;
  discount: number;
  tax: number;
  grand_total: number;
  status: DocStatus;
  payment_status: SettlementStatus;
  notes: string | null;
  posted_at: string | null;
  created_at: string;
  clients?: { name: string; client_code: string } | null;
};

export type InvoiceItemRow = {
  id: string;
  item_type: InvoiceItemType;
  ref_table: string | null;
  ref_id: string | null;
  description: string;
  qty: number;
  unit_price: number;
  total: number;
};

export type InvoiceBalanceRow = {
  invoice_id: string;
  invoice_no: string;
  client_id: string;
  invoice_date: string;
  due_date: string | null;
  grand_total: number;
  paid: number;
  balance: number;
  status: DocStatus;
  payment_status: SettlementStatus;
};

export type ClientPaymentRow = {
  id: string;
  payment_no: string;
  client_id: string;
  amount: number;
  received_at: string;
  method: PaymentMethod;
  reference: string | null;
  notes: string | null;
  status: DocStatus;
  financial_accounts?: { name: string } | null;
  clients?: { name: string; client_code: string } | null;
};

export type UninvoicedSale = {
  kind: InvoiceItemType;
  id: string;
  reference: string;
  description: string;
  date: string;
  amount: number;
};

export const INVOICE_STATUS_LABELS: Record<DocStatus, string> = {
  draft: "Draft",
  posted: "Posted",
  void: "Void",
  cancelled: "Cancelled",
};

export const INVOICE_ITEM_LABELS: Record<InvoiceItemType, string> = {
  ticket: "Air ticket",
  visa: "Visa",
  package: "Package",
  other: "Other",
};

export function invoiceStatusVariant(
  status: DocStatus,
): "default" | "secondary" | "outline" | "destructive" {
  if (status === "posted") return "secondary";
  if (status === "void" || status === "cancelled") return "destructive";
  return "default";
}

export function settlementVariant(
  status: SettlementStatus,
): "default" | "secondary" | "outline" | "destructive" {
  if (status === "paid") return "secondary";
  if (status === "partial") return "outline";
  return "destructive";
}

const INVOICE_COLUMNS =
  "id, invoice_no, client_id, invoice_date, due_date, reference, subtotal, discount, tax, grand_total, status, payment_status, notes, posted_at, created_at";

export function invoiceListQuery(
  orgId: string | undefined,
  filters: { search: string; status: string },
) {
  return {
    queryKey: ["invoices", orgId, filters.search, filters.status] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<InvoiceRow[]> => {
      let q = supabase
        .from("invoices")
        .select(`${INVOICE_COLUMNS}, clients!inner(name, client_code)`)
        .eq("organization_id", orgId!)
        .order("invoice_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100);
      const term = filters.search.trim();
      if (term) {
        q = q.or(`invoice_no.ilike.%${term}%,reference.ilike.%${term}%,notes.ilike.%${term}%`);
      }
      if (filters.status !== "all") q = q.eq("status", filters.status as DocStatus);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as InvoiceRow[];
    },
  };
}

export function invoiceQuery(orgId: string | undefined, invoiceId: string) {
  return {
    queryKey: ["invoice", orgId, invoiceId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<InvoiceRow | null> => {
      const { data, error } = await supabase
        .from("invoices")
        .select(`${INVOICE_COLUMNS}, clients!inner(name, client_code)`)
        .eq("organization_id", orgId!)
        .eq("id", invoiceId)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as unknown as InvoiceRow | null;
    },
  };
}

export function invoiceItemsQuery(orgId: string | undefined, invoiceId: string) {
  return {
    queryKey: ["invoice-items", orgId, invoiceId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<InvoiceItemRow[]> => {
      const { data, error } = await supabase
        .from("invoice_items")
        .select("id, item_type, ref_table, ref_id, description, qty, unit_price, total")
        .eq("organization_id", orgId!)
        .eq("invoice_id", invoiceId)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as InvoiceItemRow[];
    },
  };
}

export function invoiceBalancesQuery(orgId: string | undefined, clientId?: string) {
  return {
    queryKey: ["invoice-balances", orgId, clientId ?? "all"] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<InvoiceBalanceRow[]> => {
      let q = supabase
        .from("v_invoice_balances")
        .select(
          "invoice_id, invoice_no, client_id, invoice_date, due_date, grand_total, paid, balance, status, payment_status",
        )
        .eq("organization_id", orgId!)
        .order("invoice_date", { ascending: false });
      if (clientId) q = q.eq("client_id", clientId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as InvoiceBalanceRow[];
    },
  };
}

export function receivablesQuery(orgId: string | undefined) {
  return {
    queryKey: ["client-receivables", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase
        .from("v_client_receivables")
        .select("client_id, receivable")
        .eq("organization_id", orgId!);
      if (error) throw error;
      const map: Record<string, number> = {};
      for (const row of data ?? []) {
        if (row.client_id) map[row.client_id] = Number(row.receivable ?? 0);
      }
      return map;
    },
  };
}

export function clientPaymentsQuery(orgId: string | undefined, clientId?: string) {
  return {
    queryKey: ["client-payments", orgId, clientId ?? "all"] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<ClientPaymentRow[]> => {
      let q = supabase
        .from("client_payments")
        .select(
          "id, payment_no, client_id, amount, received_at, method, reference, notes, status, financial_accounts(name), clients!inner(name, client_code)",
        )
        .eq("organization_id", orgId!)
        .order("received_at", { ascending: false })
        .limit(100);
      if (clientId) q = q.eq("client_id", clientId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as ClientPaymentRow[];
    },
  };
}

/** Everything sold to a client that has not been put on an invoice yet. */
export function uninvoicedSalesQuery(orgId: string | undefined, clientId: string) {
  return {
    queryKey: ["uninvoiced-sales", orgId, clientId] as const,
    enabled: !!orgId && !!clientId,
    queryFn: async (): Promise<UninvoicedSale[]> => {
      const [tickets, visas, packages] = await Promise.all([
        supabase
          .from("tickets")
          .select("id, ticket_no, pnr, origin, destination, issue_date, selling_price")
          .eq("organization_id", orgId!)
          .eq("client_id", clientId)
          .is("invoice_id", null)
          .not("status", "in", "(void,cancelled)")
          .order("issue_date", { ascending: false })
          .limit(100),
        supabase
          .from("visa_applications")
          .select("id, application_no, country, visa_type, applied_date, selling_price")
          .eq("organization_id", orgId!)
          .eq("client_id", clientId)
          .is("invoice_id", null)
          .neq("status", "cancelled")
          .order("applied_date", { ascending: false })
          .limit(100),
        supabase
          .from("packages")
          .select("id, booking_no, title, destination, booking_date, selling_price")
          .eq("organization_id", orgId!)
          .eq("client_id", clientId)
          .is("invoice_id", null)
          .neq("status", "cancelled")
          .order("booking_date", { ascending: false })
          .limit(100),
      ]);
      if (tickets.error) throw tickets.error;
      if (visas.error) throw visas.error;
      if (packages.error) throw packages.error;

      const rows: UninvoicedSale[] = [];
      for (const t of tickets.data ?? []) {
        rows.push({
          kind: "ticket",
          id: t.id,
          reference: t.ticket_no,
          description: [t.pnr, [t.origin, t.destination].filter(Boolean).join("–")]
            .filter(Boolean)
            .join(" · "),
          date: t.issue_date,
          amount: Number(t.selling_price ?? 0),
        });
      }
      for (const v of visas.data ?? []) {
        rows.push({
          kind: "visa",
          id: v.id,
          reference: v.application_no,
          description: [v.country, v.visa_type].filter(Boolean).join(" · "),
          date: v.applied_date,
          amount: Number(v.selling_price ?? 0),
        });
      }
      for (const p of packages.data ?? []) {
        rows.push({
          kind: "package",
          id: p.id,
          reference: p.booking_no,
          description: [p.title, p.destination].filter(Boolean).join(" · "),
          date: p.booking_date,
          amount: Number(p.selling_price ?? 0),
        });
      }
      return rows.sort((a, b) => (a.date < b.date ? 1 : -1));
    },
  };
}

export async function createInvoiceFromSales(input: {
  orgId: string;
  clientId: string;
  ticketIds: string[];
  visaIds: string[];
  packageIds: string[];
  invoiceDate?: string;
  dueDate?: string;
  reference?: string;
}) {
  const { data, error } = await supabase.rpc("create_invoice_from_sales", {
    _org: input.orgId,
    _client_id: input.clientId,
    _ticket_ids: input.ticketIds,
    _visa_ids: input.visaIds,
    _package_ids: input.packageIds,
    ...(input.invoiceDate ? { _invoice_date: input.invoiceDate } : {}),
    ...(input.dueDate ? { _due_date: input.dueDate } : {}),
    ...(input.reference ? { _reference: input.reference } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function createInvoice(input: {
  orgId: string;
  clientId: string;
  items: { description: string; qty: number; unitPrice: number; itemType?: InvoiceItemType }[];
  invoiceDate?: string;
  dueDate?: string;
  reference?: string;
  discount?: number;
  tax?: number;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("create_invoice", {
    _org: input.orgId,
    _client_id: input.clientId,
    _items: input.items.map((i) => ({
      description: i.description,
      qty: i.qty,
      unit_price: i.unitPrice,
      item_type: i.itemType ?? "other",
    })),
    _discount: input.discount ?? 0,
    _tax: input.tax ?? 0,
    ...(input.invoiceDate ? { _invoice_date: input.invoiceDate } : {}),
    ...(input.dueDate ? { _due_date: input.dueDate } : {}),
    ...(input.reference ? { _reference: input.reference } : {}),
    ...(input.notes ? { _notes: input.notes } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function postInvoice(orgId: string, invoiceId: string) {
  const { data, error } = await supabase.rpc("post_invoice", {
    _org: orgId,
    _invoice_id: invoiceId,
  });
  if (error) throw error;
  return data as string;
}

export async function voidInvoice(orgId: string, invoiceId: string, reason?: string) {
  const { data, error } = await supabase.rpc("void_invoice", {
    _org: orgId,
    _invoice_id: invoiceId,
    ...(reason ? { _reason: reason } : {}),
  });
  if (error) throw error;
  return data as string | null;
}

export async function createClientPayment(input: {
  orgId: string;
  clientId: string;
  amount: number;
  financialAccountId: string;
  allocations: { invoice_id: string; amount: number }[];
  receivedAt?: string;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("create_client_payment", {
    _org: input.orgId,
    _client_id: input.clientId,
    _amount: input.amount,
    _financial_account_id: input.financialAccountId,
    _allocations: input.allocations,
    _method: input.method,
    ...(input.receivedAt ? { _received_at: input.receivedAt } : {}),
    ...(input.reference ? { _reference: input.reference } : {}),
    ...(input.notes ? { _notes: input.notes } : {}),
  });
  if (error) throw error;
  return data as string;
}
