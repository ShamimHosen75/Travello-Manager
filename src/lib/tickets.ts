import { supabase } from "@/integrations/supabase/client";
import type { BookingStatus } from "@/lib/bookings";

export type CabinClass = "economy" | "premium_economy" | "business" | "first";
export type TicketStatus =
  | "booked"
  | "issued"
  | "reissued"
  | "void"
  | "cancelled"
  | "refund_requested"
  | "refunded";
export type TripType = "oneway" | "round" | "multicity";
export type TicketAction = "reissue" | "void" | "cancel" | "refund_request" | "refund";

export type TicketDetail = {
  id: string;
  ticket_no: string;
  pnr: string | null;
  client_id: string;
  passenger_id: string | null;
  airline_id: string | null;
  airline_name: string | null;
  airline_iata: string | null;
  gds: string | null;
  cabin_class: CabinClass;
  origin: string | null;
  destination: string | null;
  trip_type: TripType;
  issue_date: string;
  departure_date: string | null;
  return_date: string | null;
  supplier_base_fare: number;
  supplier_tax: number;
  supplier_fee: number;
  supplier_cost: number;
  service_charge: number;
  discount: number;
  direct_expense: number;
  selling_price: number;
  profit: number;
  currency: string;
  status: TicketStatus;
  remarks: string | null;
  created_at: string;
  booking_id?: string | null;
  clients?: { name: string; client_code: string } | null;
  passengers?: { full_name: string; passport_no: string | null } | null;
  bookings?: {
    id: string;
    booking_no: string;
    status: BookingStatus;
    booking_date: string;
    pnr: string | null;
    gds: string | null;
    quoted_fare: number;
    pax: number;
  } | null;
};


export type TicketTransaction = {
  id: string;
  txn_type: "issue" | TicketAction;
  txn_date: string;
  from_status: TicketStatus | null;
  to_status: TicketStatus;
  fare_difference: number;
  airline_penalty: number;
  supplier_fee: number;
  agency_service_charge: number;
  customer_charge: number;
  supplier_cost_delta: number;
  profit_delta: number;
  refundable_amount: number;
  notes: string | null;
  created_at: string;
};

export const CABIN_LABELS: Record<CabinClass, string> = {
  economy: "Economy",
  premium_economy: "Premium economy",
  business: "Business",
  first: "First",
};

export const TRIP_LABELS: Record<TripType, string> = {
  oneway: "One way",
  round: "Round trip",
  multicity: "Multi-city",
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  booked: "Booked",
  issued: "Issued",
  reissued: "Reissued",
  void: "Voided",
  cancelled: "Cancelled",
  refund_requested: "Refund requested",
  refunded: "Refunded",
};

export const ACTION_LABELS: Record<TicketAction, string> = {
  reissue: "Reissue",
  void: "Void",
  cancel: "Cancel",
  refund_request: "Request refund",
  refund: "Pay refund",
};

export const TXN_LABELS: Record<TicketTransaction["txn_type"], string> = {
  issue: "Issued",
  ...ACTION_LABELS,
};

/** Which lifecycle actions the database will accept from the current status. */
export function allowedActions(status: TicketStatus): TicketAction[] {
  switch (status) {
    case "booked":
      return ["void", "cancel"];
    case "issued":
      return ["reissue", "void", "cancel", "refund_request"];
    case "reissued":
      return ["reissue", "cancel", "refund_request"];
    case "cancelled":
      return ["refund_request"];
    case "refund_requested":
      return ["refund"];
    default:
      return [];
  }
}

const TICKET_COLUMNS =
  "id, ticket_no, pnr, client_id, passenger_id, airline_id, airline_name, airline_iata, gds, cabin_class, origin, destination, trip_type, issue_date, departure_date, return_date, supplier_base_fare, supplier_tax, supplier_fee, supplier_cost, service_charge, discount, direct_expense, selling_price, profit, currency, status, remarks, created_at";

export function ticketListQuery(
  orgId: string | undefined,
  filters: { search: string; status: string },
) {
  return {
    queryKey: ["tickets", orgId, filters.search, filters.status] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<TicketDetail[]> => {
      let q = supabase
        .from("tickets")
        .select(`${TICKET_COLUMNS}, clients!inner(name, client_code)`)
        .eq("organization_id", orgId!)
        .order("issue_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100);
      const term = filters.search.trim();
      if (term) {
        q = q.or(
          `ticket_no.ilike.%${term}%,pnr.ilike.%${term}%,airline_name.ilike.%${term}%,origin.ilike.%${term}%,destination.ilike.%${term}%`,
        );
      }
      if (filters.status !== "all") q = q.eq("status", filters.status as TicketStatus);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as TicketDetail[];
    },
  };
}

export function ticketQuery(orgId: string | undefined, ticketId: string) {
  return {
    queryKey: ["ticket", orgId, ticketId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<TicketDetail | null> => {
      const { data, error } = await supabase
        .from("tickets")
        .select(
          `${TICKET_COLUMNS}, booking_id, clients!inner(name, client_code), passengers(full_name, passport_no), bookings(id, booking_no, status, booking_date, pnr, gds, quoted_fare, pax)`,
        )
        .eq("organization_id", orgId!)
        .eq("id", ticketId)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as unknown as TicketDetail | null;
    },
  };
}

export function ticketHistoryQuery(orgId: string | undefined, ticketId: string) {
  return {
    queryKey: ["ticket-history", orgId, ticketId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<TicketTransaction[]> => {
      const { data, error } = await supabase
        .from("ticket_transactions")
        .select(
          "id, txn_type, txn_date, from_status, to_status, fare_difference, airline_penalty, supplier_fee, agency_service_charge, customer_charge, supplier_cost_delta, profit_delta, refundable_amount, notes, created_at",
        )
        .eq("organization_id", orgId!)
        .eq("ticket_id", ticketId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as TicketTransaction[];
    },
  };
}

export async function createTicket(input: {
  orgId: string;
  clientId: string;
  passengerId?: string;
  pnr?: string;
  airlineId?: string;
  airlineName?: string;
  airlineIata?: string;
  gds?: string;
  cabinClass: CabinClass;
  origin?: string;
  destination?: string;
  tripType: TripType;
  issueDate?: string;
  departureDate?: string;
  returnDate?: string;
  supplierBaseFare: number;
  supplierTax: number;
  supplierFee: number;
  serviceCharge: number;
  discount: number;
  directExpense: number;
  sellingPrice: number;
  status: "booked" | "issued";
  remarks?: string;
}) {
  const { data, error } = await supabase.rpc("create_ticket", {
    _org: input.orgId,
    _client_id: input.clientId,
    _cabin_class: input.cabinClass,
    _trip_type: input.tripType,
    _supplier_base_fare: input.supplierBaseFare,
    _supplier_tax: input.supplierTax,
    _supplier_fee: input.supplierFee,
    _service_charge: input.serviceCharge,
    _discount: input.discount,
    _direct_expense: input.directExpense,
    _selling_price: input.sellingPrice,
    _status: input.status,
    ...(input.passengerId ? { _passenger_id: input.passengerId } : {}),
    ...(input.pnr ? { _pnr: input.pnr } : {}),
    ...(input.airlineId ? { _airline_id: input.airlineId } : {}),
    ...(input.airlineName ? { _airline_name: input.airlineName } : {}),
    ...(input.airlineIata ? { _airline_iata: input.airlineIata } : {}),
    ...(input.gds ? { _gds: input.gds } : {}),
    ...(input.origin ? { _origin: input.origin } : {}),
    ...(input.destination ? { _destination: input.destination } : {}),
    ...(input.issueDate ? { _issue_date: input.issueDate } : {}),
    ...(input.departureDate ? { _departure_date: input.departureDate } : {}),
    ...(input.returnDate ? { _return_date: input.returnDate } : {}),
    ...(input.remarks ? { _remarks: input.remarks } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function ticketLifecycleAction(input: {
  orgId: string;
  ticketId: string;
  action: TicketAction;
  txnDate?: string;
  fareDifference?: number;
  airlinePenalty?: number;
  supplierFee?: number;
  agencyServiceCharge?: number;
  customerCharge?: number;
  refundableAmount?: number;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("ticket_lifecycle_action", {
    _org: input.orgId,
    _ticket_id: input.ticketId,
    _action: input.action,
    _fare_difference: input.fareDifference ?? 0,
    _airline_penalty: input.airlinePenalty ?? 0,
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

export function statusVariant(status: TicketStatus): "default" | "secondary" | "outline" | "destructive" {
  if (status === "issued" || status === "reissued") return "secondary";
  if (status === "void" || status === "cancelled") return "destructive";
  if (status === "refunded" || status === "refund_requested") return "outline";
  return "default";
}
