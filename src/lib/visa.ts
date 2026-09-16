import { supabase } from "@/integrations/supabase/client";

export type VisaStatus =
  | "draft"
  | "submitted"
  | "in_process"
  | "approved"
  | "rejected"
  | "delivered"
  | "cancelled"
  | "refunded";

export type VisaTxnType =
  | "create"
  | "submit"
  | "process"
  | "approve"
  | "reject"
  | "deliver"
  | "cancel"
  | "refund";

export type VisaAction = Exclude<VisaTxnType, "create">;

export type VisaApplication = {
  id: string;
  application_no: string;
  client_id: string;
  passenger_id: string | null;
  supplier_id: string | null;
  supplier_bill_id: string | null;
  country: string;
  visa_type: string | null;
  entry_type: string | null;
  embassy: string | null;
  supplier_ref: string | null;
  applied_date: string;
  submitted_date: string | null;
  expected_date: string | null;
  decision_date: string | null;
  visa_number: string | null;
  visa_issue_date: string | null;
  visa_expiry_date: string | null;
  embassy_fee: number;
  supplier_fee: number;
  supplier_cost: number;
  service_charge: number;
  discount: number;
  direct_expense: number;
  selling_price: number;
  profit: number;
  currency: string;
  status: VisaStatus;
  remarks: string | null;
  created_at: string;
  clients?: { name: string; client_code: string } | null;
  passengers?: { full_name: string; passport_no: string | null } | null;
  suppliers?: { name: string; supplier_code: string } | null;
};

export type VisaTransaction = {
  id: string;
  txn_type: VisaTxnType;
  txn_date: string;
  from_status: VisaStatus | null;
  to_status: VisaStatus;
  penalty: number;
  supplier_fee: number;
  agency_service_charge: number;
  customer_charge: number;
  refundable_amount: number;
  supplier_cost_delta: number;
  profit_delta: number;
  notes: string | null;
  created_at: string;
};

export const VISA_STATUS_LABELS: Record<VisaStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  in_process: "In process",
  approved: "Approved",
  rejected: "Rejected",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const VISA_ACTION_LABELS: Record<VisaAction, string> = {
  submit: "Submit to embassy",
  process: "Mark in process",
  approve: "Approve",
  reject: "Reject",
  deliver: "Hand over to client",
  cancel: "Cancel",
  refund: "Settle refund",
};

export const VISA_TXN_LABELS: Record<VisaTxnType, string> = {
  create: "Created",
  ...VISA_ACTION_LABELS,
};

export const ENTRY_TYPES = ["Single entry", "Multiple entry", "Double entry", "Transit"] as const;

/** Which lifecycle steps the database will accept from the current status. */
export function allowedVisaActions(status: VisaStatus): VisaAction[] {
  switch (status) {
    case "draft":
      return ["submit", "cancel"];
    case "submitted":
      return ["process", "approve", "reject", "cancel"];
    case "in_process":
      return ["approve", "reject", "cancel"];
    case "approved":
      return ["deliver"];
    case "rejected":
      return ["refund"];
    case "cancelled":
      return ["refund"];
    default:
      return [];
  }
}

export function visaPermission(action: VisaAction): string {
  if (action === "cancel") return "visa.cancel";
  if (action === "refund") return "visa.refund";
  return "visa.update";
}

export function visaStatusVariant(
  status: VisaStatus,
): "default" | "secondary" | "outline" | "destructive" {
  if (status === "approved" || status === "delivered") return "secondary";
  if (status === "rejected" || status === "cancelled") return "destructive";
  if (status === "refunded" || status === "in_process") return "outline";
  return "default";
}

const VISA_COLUMNS =
  "id, application_no, client_id, passenger_id, supplier_id, supplier_bill_id, country, visa_type, entry_type, embassy, supplier_ref, applied_date, submitted_date, expected_date, decision_date, visa_number, visa_issue_date, visa_expiry_date, embassy_fee, supplier_fee, supplier_cost, service_charge, discount, direct_expense, selling_price, profit, currency, status, remarks, created_at";

export function visaListQuery(
  orgId: string | undefined,
  filters: { search: string; status: string },
) {
  return {
    queryKey: ["visas", orgId, filters.search, filters.status] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<VisaApplication[]> => {
      let q = supabase
        .from("visa_applications")
        .select(`${VISA_COLUMNS}, clients!inner(name, client_code)`)
        .eq("organization_id", orgId!)
        .order("applied_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100);
      const term = filters.search.trim();
      if (term) {
        q = q.or(
          `application_no.ilike.%${term}%,country.ilike.%${term}%,visa_type.ilike.%${term}%,visa_number.ilike.%${term}%,supplier_ref.ilike.%${term}%`,
        );
      }
      if (filters.status !== "all") q = q.eq("status", filters.status as VisaStatus);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as VisaApplication[];
    },
  };
}

export function visaQuery(orgId: string | undefined, applicationId: string) {
  return {
    queryKey: ["visa", orgId, applicationId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<VisaApplication | null> => {
      const { data, error } = await supabase
        .from("visa_applications")
        .select(
          `${VISA_COLUMNS}, clients!inner(name, client_code), passengers(full_name, passport_no), suppliers(name, supplier_code)`,
        )
        .eq("organization_id", orgId!)
        .eq("id", applicationId)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as unknown as VisaApplication | null;
    },
  };
}

export function visaHistoryQuery(orgId: string | undefined, applicationId: string) {
  return {
    queryKey: ["visa-history", orgId, applicationId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<VisaTransaction[]> => {
      const { data, error } = await supabase
        .from("visa_transactions")
        .select(
          "id, txn_type, txn_date, from_status, to_status, penalty, supplier_fee, agency_service_charge, customer_charge, refundable_amount, supplier_cost_delta, profit_delta, notes, created_at",
        )
        .eq("organization_id", orgId!)
        .eq("application_id", applicationId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as VisaTransaction[];
    },
  };
}

export async function createVisaApplication(input: {
  orgId: string;
  clientId: string;
  country: string;
  passengerId?: string;
  supplierId?: string;
  visaType?: string;
  entryType?: string;
  embassy?: string;
  supplierRef?: string;
  appliedDate?: string;
  expectedDate?: string;
  embassyFee: number;
  supplierFee: number;
  serviceCharge: number;
  discount: number;
  directExpense: number;
  sellingPrice: number;
  status: "draft" | "submitted";
  remarks?: string;
}) {
  const { data, error } = await supabase.rpc("create_visa_application", {
    _org: input.orgId,
    _client_id: input.clientId,
    _country: input.country,
    _embassy_fee: input.embassyFee,
    _supplier_fee: input.supplierFee,
    _service_charge: input.serviceCharge,
    _discount: input.discount,
    _direct_expense: input.directExpense,
    _selling_price: input.sellingPrice,
    _status: input.status,
    ...(input.passengerId ? { _passenger_id: input.passengerId } : {}),
    ...(input.supplierId ? { _supplier_id: input.supplierId } : {}),
    ...(input.visaType ? { _visa_type: input.visaType } : {}),
    ...(input.entryType ? { _entry_type: input.entryType } : {}),
    ...(input.embassy ? { _embassy: input.embassy } : {}),
    ...(input.supplierRef ? { _supplier_ref: input.supplierRef } : {}),
    ...(input.appliedDate ? { _applied_date: input.appliedDate } : {}),
    ...(input.expectedDate ? { _expected_date: input.expectedDate } : {}),
    ...(input.remarks ? { _remarks: input.remarks } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function visaLifecycleAction(input: {
  orgId: string;
  applicationId: string;
  action: VisaAction;
  txnDate?: string;
  penalty?: number;
  supplierFee?: number;
  agencyServiceCharge?: number;
  customerCharge?: number;
  refundableAmount?: number;
  visaNumber?: string;
  visaIssueDate?: string;
  visaExpiryDate?: string;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("visa_lifecycle_action", {
    _org: input.orgId,
    _application_id: input.applicationId,
    _action: input.action,
    _penalty: input.penalty ?? 0,
    _supplier_fee: input.supplierFee ?? 0,
    _agency_service_charge: input.agencyServiceCharge ?? 0,
    _customer_charge: input.customerCharge ?? 0,
    _refundable_amount: input.refundableAmount ?? 0,
    ...(input.txnDate ? { _txn_date: input.txnDate } : {}),
    ...(input.visaNumber ? { _visa_number: input.visaNumber } : {}),
    ...(input.visaIssueDate ? { _visa_issue_date: input.visaIssueDate } : {}),
    ...(input.visaExpiryDate ? { _visa_expiry_date: input.visaExpiryDate } : {}),
    ...(input.notes ? { _notes: input.notes } : {}),
  });
  if (error) throw error;
  return data as string;
}

export type DashboardKpis = {
  month_start: string;
  sales: number;
  sales_prev: number;
  ticket_sales: number;
  visa_sales: number;
  package_sales: number;
  supplier_payable: number;
  client_receivable: number;
  cash_and_bank: number;
  invoices_outstanding: number;
  invoices_overdue: number;
  invoices_draft: number;
  uninvoiced_sales: number;
  packages_live: number;
  bookings_open: number;
  bookings_expiring: number;
  bookings_value: number;
  visa_pipeline: number;
  passports_expiring: number;
  upcoming_travel: number;
  show_profit: boolean;
  profit?: number;
  profit_prev?: number;
  ticket_profit?: number;
  visa_profit?: number;
  package_profit?: number;
};

export function dashboardKpisQuery(orgId: string | undefined) {
  return {
    queryKey: ["dashboard-kpis", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<DashboardKpis> => {
      const { data, error } = await supabase.rpc("dashboard_kpis", { _org: orgId! });
      if (error) throw error;
      return data as unknown as DashboardKpis;
    },
  };
}

export function percentChange(current: number, previous: number): number | null {
  if (!previous) return current ? null : 0;
  return ((current - previous) / previous) * 100;
}

/* ------------------------------------------------------------------ */
/* Visa money ledger and supplier billing                             */
/* ------------------------------------------------------------------ */

export type VisaLedgerRow = {
  application_id: string;
  application_no: string;
  applied_date: string;
  client_id: string;
  client_name: string;
  supplier_id: string | null;
  supplier_name: string | null;
  country: string;
  status: VisaStatus;
  selling_price: number;
  supplier_cost: number;
  service_charge: number;
  discount: number;
  direct_expense: number;
  profit: number;
  supplier_bill_id: string | null;
  supplier_bill_no: string | null;
  supplier_bill_status: string | null;
  supplier_payment_status: string | null;
  invoice_id: string | null;
  invoice_no: string | null;
  invoice_status: string | null;
  client_payment_status: string | null;
  client_paid: number;
  client_due: number;
};

export function visaLedgerQuery(orgId: string | undefined, search: string) {
  return {
    queryKey: ["visa-ledger", orgId, search] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<VisaLedgerRow[]> => {
      let q = supabase
        .from("v_visa_ledger")
        .select(
          "application_id, application_no, applied_date, client_id, client_name, supplier_id, supplier_name, country, status, selling_price, supplier_cost, service_charge, discount, direct_expense, profit, supplier_bill_id, supplier_bill_no, supplier_bill_status, supplier_payment_status, invoice_id, invoice_no, invoice_status, client_payment_status, client_paid, client_due",
        )
        .eq("organization_id", orgId!)
        .order("applied_date", { ascending: false })
        .limit(200);
      const term = search.trim();
      if (term) {
        q = q.or(
          `application_no.ilike.%${term}%,country.ilike.%${term}%,client_name.ilike.%${term}%,supplier_name.ilike.%${term}%`,
        );
      }
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as VisaLedgerRow[];
    },
  };
}

/** Visa applications with a supplier cost that have not been billed yet. */
export function unbilledVisasQuery(orgId: string | undefined) {
  return {
    queryKey: ["unbilled-visas", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<VisaApplication[]> => {
      const { data, error } = await supabase
        .from("visa_applications")
        .select(VISA_COLUMNS)
        .eq("organization_id", orgId!)
        .is("supplier_bill_id", null)
        .neq("status", "cancelled")
        .gt("supplier_cost", 0)
        .order("applied_date", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as VisaApplication[];
    },
  };
}

export async function createSupplierBillFromVisas(input: {
  orgId: string;
  supplierId: string;
  visaIds: string[];
  billDate?: string;
  dueDate?: string;
  reference?: string;
}) {
  const { data, error } = await supabase.rpc("create_supplier_bill_from_visas", {
    _org: input.orgId,
    _supplier_id: input.supplierId,
    _visa_ids: input.visaIds,
    ...(input.billDate ? { _bill_date: input.billDate } : {}),
    ...(input.dueDate ? { _due_date: input.dueDate } : {}),
    ...(input.reference ? { _reference: input.reference } : {}),
  });
  if (error) throw error;
  return data as string;
}
