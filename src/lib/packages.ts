import { supabase } from "@/integrations/supabase/client";

export type PackageStatus =
  | "draft"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "refunded";
export type PackageTxnType = "create" | "confirm" | "start" | "complete" | "cancel" | "refund";
export type PackageAction = Exclude<PackageTxnType, "create">;

export type PackageRow = {
  id: string;
  booking_no: string;
  client_id: string;
  passenger_id: string | null;
  supplier_id: string | null;
  supplier_bill_id: string | null;
  invoice_id: string | null;
  title: string;
  destination: string | null;
  package_type: string | null;
  pax: number;
  start_date: string | null;
  end_date: string | null;
  booking_date: string;
  hotel_cost: number;
  transport_cost: number;
  other_cost: number;
  supplier_fee: number;
  supplier_cost: number;
  service_charge: number;
  discount: number;
  direct_expense: number;
  selling_price: number;
  profit: number;
  currency: string;
  status: PackageStatus;
  remarks: string | null;
  created_at: string;
  clients?: { name: string; client_code: string } | null;
  passengers?: { full_name: string; passport_no: string | null } | null;
  suppliers?: { name: string; supplier_code: string } | null;
};

export type PackageTransaction = {
  id: string;
  txn_type: PackageTxnType;
  txn_date: string;
  from_status: PackageStatus | null;
  to_status: PackageStatus;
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

export const PACKAGE_STATUS_LABELS: Record<PackageStatus, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  in_progress: "Travelling",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const PACKAGE_ACTION_LABELS: Record<PackageAction, string> = {
  confirm: "Confirm booking",
  start: "Mark as travelling",
  complete: "Mark completed",
  cancel: "Cancel",
  refund: "Settle refund",
};

export const PACKAGE_TXN_LABELS: Record<PackageTxnType, string> = {
  create: "Created",
  ...PACKAGE_ACTION_LABELS,
};

export const PACKAGE_TYPES = [
  "Umrah",
  "Hajj",
  "Holiday",
  "Honeymoon",
  "Group tour",
  "Corporate tour",
  "Study tour",
] as const;

export function allowedPackageActions(status: PackageStatus): PackageAction[] {
  switch (status) {
    case "draft":
      return ["confirm", "cancel"];
    case "confirmed":
      return ["start", "complete", "cancel"];
    case "in_progress":
      return ["complete", "cancel"];
    case "cancelled":
      return ["refund"];
    default:
      return [];
  }
}

export function packagePermission(action: PackageAction): string {
  if (action === "cancel") return "package.cancel";
  if (action === "refund") return "package.refund";
  return "package.update";
}

export function packageStatusVariant(
  status: PackageStatus,
): "default" | "secondary" | "outline" | "destructive" {
  if (status === "confirmed" || status === "completed") return "secondary";
  if (status === "cancelled") return "destructive";
  if (status === "in_progress" || status === "refunded") return "outline";
  return "default";
}

const PACKAGE_COLUMNS =
  "id, booking_no, client_id, passenger_id, supplier_id, supplier_bill_id, invoice_id, title, destination, package_type, pax, start_date, end_date, booking_date, hotel_cost, transport_cost, other_cost, supplier_fee, supplier_cost, service_charge, discount, direct_expense, selling_price, profit, currency, status, remarks, created_at";

export function packageListQuery(
  orgId: string | undefined,
  filters: { search: string; status: string },
) {
  return {
    queryKey: ["packages", orgId, filters.search, filters.status] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<PackageRow[]> => {
      let q = supabase
        .from("packages")
        .select(`${PACKAGE_COLUMNS}, clients!inner(name, client_code)`)
        .eq("organization_id", orgId!)
        .order("booking_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100);
      const term = filters.search.trim();
      if (term) {
        q = q.or(
          `booking_no.ilike.%${term}%,title.ilike.%${term}%,destination.ilike.%${term}%,package_type.ilike.%${term}%`,
        );
      }
      if (filters.status !== "all") q = q.eq("status", filters.status as PackageStatus);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as PackageRow[];
    },
  };
}

export function packageQuery(orgId: string | undefined, packageId: string) {
  return {
    queryKey: ["package", orgId, packageId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<PackageRow | null> => {
      const { data, error } = await supabase
        .from("packages")
        .select(
          `${PACKAGE_COLUMNS}, clients!inner(name, client_code), passengers(full_name, passport_no), suppliers(name, supplier_code)`,
        )
        .eq("organization_id", orgId!)
        .eq("id", packageId)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as unknown as PackageRow | null;
    },
  };
}

export function packageHistoryQuery(orgId: string | undefined, packageId: string) {
  return {
    queryKey: ["package-history", orgId, packageId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<PackageTransaction[]> => {
      const { data, error } = await supabase
        .from("package_transactions")
        .select(
          "id, txn_type, txn_date, from_status, to_status, penalty, supplier_fee, agency_service_charge, customer_charge, refundable_amount, supplier_cost_delta, profit_delta, notes, created_at",
        )
        .eq("organization_id", orgId!)
        .eq("package_id", packageId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as PackageTransaction[];
    },
  };
}

export function unbilledPackagesQuery(orgId: string | undefined) {
  return {
    queryKey: ["unbilled-packages", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<PackageRow[]> => {
      const { data, error } = await supabase
        .from("packages")
        .select(PACKAGE_COLUMNS)
        .eq("organization_id", orgId!)
        .is("supplier_bill_id", null)
        .neq("status", "cancelled")
        .gt("supplier_cost", 0)
        .order("booking_date", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as PackageRow[];
    },
  };
}

export async function createPackage(input: {
  orgId: string;
  clientId: string;
  title: string;
  passengerId?: string;
  supplierId?: string;
  destination?: string;
  packageType?: string;
  pax: number;
  startDate?: string;
  endDate?: string;
  bookingDate?: string;
  hotelCost: number;
  transportCost: number;
  otherCost: number;
  supplierFee: number;
  serviceCharge: number;
  discount: number;
  directExpense: number;
  sellingPrice: number;
  status: "draft" | "confirmed";
  remarks?: string;
}) {
  const { data, error } = await supabase.rpc("create_package", {
    _org: input.orgId,
    _client_id: input.clientId,
    _title: input.title,
    _pax: input.pax,
    _hotel_cost: input.hotelCost,
    _transport_cost: input.transportCost,
    _other_cost: input.otherCost,
    _supplier_fee: input.supplierFee,
    _service_charge: input.serviceCharge,
    _discount: input.discount,
    _direct_expense: input.directExpense,
    _selling_price: input.sellingPrice,
    _status: input.status,
    ...(input.passengerId ? { _passenger_id: input.passengerId } : {}),
    ...(input.supplierId ? { _supplier_id: input.supplierId } : {}),
    ...(input.destination ? { _destination: input.destination } : {}),
    ...(input.packageType ? { _package_type: input.packageType } : {}),
    ...(input.startDate ? { _start_date: input.startDate } : {}),
    ...(input.endDate ? { _end_date: input.endDate } : {}),
    ...(input.bookingDate ? { _booking_date: input.bookingDate } : {}),
    ...(input.remarks ? { _remarks: input.remarks } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function packageLifecycleAction(input: {
  orgId: string;
  packageId: string;
  action: PackageAction;
  txnDate?: string;
  penalty?: number;
  supplierFee?: number;
  agencyServiceCharge?: number;
  customerCharge?: number;
  refundableAmount?: number;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("package_lifecycle_action", {
    _org: input.orgId,
    _package_id: input.packageId,
    _action: input.action,
    _penalty: input.penalty ?? 0,
    _supplier_fee: input.supplierFee ?? 0,
    _agency_service_charge: input.agencyServiceCharge ?? 0,
    _customer_charge: input.customerCharge ?? 0,
    _refundable_amount: input.refundableAmount ?? 0,
    ...(input.txnDate ? { _txn_date: input.txnDate } : {}),
    ...(input.notes ? { _notes: input.notes } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function createSupplierBillFromPackages(input: {
  orgId: string;
  supplierId: string;
  packageIds: string[];
  billDate?: string;
  dueDate?: string;
  reference?: string;
}) {
  const { data, error } = await supabase.rpc("create_supplier_bill_from_packages", {
    _org: input.orgId,
    _supplier_id: input.supplierId,
    _package_ids: input.packageIds,
    ...(input.billDate ? { _bill_date: input.billDate } : {}),
    ...(input.dueDate ? { _due_date: input.dueDate } : {}),
    ...(input.reference ? { _reference: input.reference } : {}),
  });
  if (error) throw error;
  return data as string;
}
