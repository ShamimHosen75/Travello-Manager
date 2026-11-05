import { supabase } from "@/integrations/supabase/client";
import type { CabinClass, TripType } from "@/lib/tickets";

export type BookingStatus =
  | "inquiry"
  | "held"
  | "confirmed"
  | "ticketed"
  | "expired"
  | "cancelled";
export type BookingTxnType = "create" | "hold" | "confirm" | "ticket" | "expire" | "cancel";
export type BookingAction = "hold" | "confirm" | "expire" | "cancel";

export type BookingRow = {
  id: string;
  booking_no: string;
  client_id: string;
  passenger_id: string | null;
  airline_id: string | null;
  airline_name: string | null;
  pnr: string | null;
  gds: string | null;
  cabin_class: CabinClass;
  trip_type: TripType;
  origin: string | null;
  destination: string | null;
  pax: number;
  booking_date: string;
  departure_date: string | null;
  return_date: string | null;
  hotel_name: string | null;
  hotel_check_in: string | null;
  hotel_check_out: string | null;
  hold_deadline: string | null;
  quoted_fare: number;
  estimated_cost: number;
  currency: string;
  status: BookingStatus;
  remarks: string | null;
  created_at: string;
  clients?: { name: string; client_code: string } | null;
  passengers?: { full_name: string; passport_no: string | null } | null;
};

export type BookingTransaction = {
  id: string;
  txn_type: BookingTxnType;
  txn_date: string;
  from_status: BookingStatus | null;
  to_status: BookingStatus;
  notes: string | null;
  created_at: string;
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  inquiry: "Inquiry",
  held: "On hold",
  confirmed: "Confirmed",
  ticketed: "Ticketed",
  expired: "Expired",
  cancelled: "Cancelled",
};

export const BOOKING_ACTION_LABELS: Record<BookingAction, string> = {
  hold: "Put on hold",
  confirm: "Confirm booking",
  expire: "Mark expired",
  cancel: "Cancel booking",
};

export const BOOKING_TXN_LABELS: Record<BookingTxnType, string> = {
  create: "Created",
  ticket: "Ticket issued",
  ...BOOKING_ACTION_LABELS,
};

export function allowedBookingActions(status: BookingStatus): BookingAction[] {
  switch (status) {
    case "inquiry":
      return ["hold", "confirm", "expire", "cancel"];
    case "held":
      return ["confirm", "expire", "cancel"];
    case "confirmed":
      return ["expire", "cancel"];
    default:
      return [];
  }
}

export function canIssueTicket(status: BookingStatus): boolean {
  return status === "inquiry" || status === "held" || status === "confirmed";
}

export function bookingPermission(action: BookingAction): string {
  return action === "cancel" ? "ticket.cancel" : "ticket.update";
}

export function bookingStatusVariant(
  status: BookingStatus,
): "default" | "secondary" | "outline" | "destructive" {
  if (status === "confirmed" || status === "ticketed") return "secondary";
  if (status === "cancelled" || status === "expired") return "destructive";
  if (status === "held") return "outline";
  return "default";
}

const BOOKING_COLUMNS =
  "id, booking_no, client_id, passenger_id, airline_id, airline_name, pnr, gds, cabin_class, trip_type, origin, destination, pax, booking_date, departure_date, return_date, hotel_name, hotel_check_in, hotel_check_out, hold_deadline, quoted_fare, estimated_cost, currency, status, remarks, created_at";

export function bookingListQuery(
  orgId: string | undefined,
  filters: { search: string; status: string },
) {
  return {
    queryKey: ["bookings", orgId, filters.search, filters.status] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<BookingRow[]> => {
      let q = supabase
        .from("bookings")
        .select(`${BOOKING_COLUMNS}, clients!inner(name, client_code)`)
        .eq("organization_id", orgId!)
        .order("booking_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100);
      const term = filters.search.trim();
      if (term) {
        q = q.or(
          `booking_no.ilike.%${term}%,pnr.ilike.%${term}%,airline_name.ilike.%${term}%,origin.ilike.%${term}%,destination.ilike.%${term}%`,
        );
      }
      if (filters.status !== "all") q = q.eq("status", filters.status as BookingStatus);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as BookingRow[];
    },
  };
}

export function bookingQuery(orgId: string | undefined, bookingId: string) {
  return {
    queryKey: ["booking", orgId, bookingId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<BookingRow | null> => {
      const { data, error } = await supabase
        .from("bookings")
        .select(
          `${BOOKING_COLUMNS}, clients!inner(name, client_code), passengers(full_name, passport_no)`,
        )
        .eq("organization_id", orgId!)
        .eq("id", bookingId)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as unknown as BookingRow | null;
    },
  };
}

export function bookingHistoryQuery(orgId: string | undefined, bookingId: string) {
  return {
    queryKey: ["booking-history", orgId, bookingId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<BookingTransaction[]> => {
      const { data, error } = await supabase
        .from("booking_transactions")
        .select("id, txn_type, txn_date, from_status, to_status, notes, created_at")
        .eq("organization_id", orgId!)
        .eq("booking_id", bookingId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as BookingTransaction[];
    },
  };
}

export function bookingTicketQuery(orgId: string | undefined, bookingId: string) {
  return {
    queryKey: ["booking-ticket", orgId, bookingId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<{ id: string; ticket_no: string } | null> => {
      const { data, error } = await supabase
        .from("tickets")
        .select("id, ticket_no")
        .eq("organization_id", orgId!)
        .eq("booking_id", bookingId)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as { id: string; ticket_no: string } | null;
    },
  };
}

export async function createBooking(input: {
  orgId: string;
  clientId: string;
  passengerId?: string;
  airlineId?: string;
  pnr?: string;
  gds?: string;
  cabinClass: CabinClass;
  tripType: TripType;
  origin?: string;
  destination?: string;
  pax: number;
  bookingDate?: string;
  departureDate?: string;
  returnDate?: string;
  holdDeadline?: string;
  quotedFare: number;
  estimatedCost: number;
  status: "inquiry" | "held" | "confirmed";
  remarks?: string;
  hotelName?: string;
  hotelCheckIn?: string;
  hotelCheckOut?: string;
}) {
  const { data, error } = await supabase.rpc("create_booking_with_hotel", {
    _org: input.orgId,
    _client_id: input.clientId,
    _cabin_class: input.cabinClass,
    _trip_type: input.tripType,
    _pax: input.pax,
    _quoted_fare: input.quotedFare,
    _estimated_cost: input.estimatedCost,
    _status: input.status,
    ...(input.hotelName ? { _hotel_name: input.hotelName } : {}),
    ...(input.hotelCheckIn ? { _hotel_check_in: input.hotelCheckIn } : {}),
    ...(input.hotelCheckOut ? { _hotel_check_out: input.hotelCheckOut } : {}),
    ...(input.passengerId ? { _passenger_id: input.passengerId } : {}),
    ...(input.airlineId ? { _airline_id: input.airlineId } : {}),
    ...(input.pnr ? { _pnr: input.pnr } : {}),
    ...(input.gds ? { _gds: input.gds } : {}),
    ...(input.origin ? { _origin: input.origin } : {}),
    ...(input.destination ? { _destination: input.destination } : {}),
    ...(input.bookingDate ? { _booking_date: input.bookingDate } : {}),
    ...(input.departureDate ? { _departure_date: input.departureDate } : {}),
    ...(input.returnDate ? { _return_date: input.returnDate } : {}),
    ...(input.holdDeadline ? { _hold_deadline: input.holdDeadline } : {}),
    ...(input.remarks ? { _remarks: input.remarks } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function bookingLifecycleAction(input: {
  orgId: string;
  bookingId: string;
  action: BookingAction;
  txnDate?: string;
  holdDeadline?: string;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("booking_lifecycle_action", {
    _org: input.orgId,
    _booking_id: input.bookingId,
    _action: input.action,
    ...(input.txnDate ? { _txn_date: input.txnDate } : {}),
    ...(input.holdDeadline ? { _hold_deadline: input.holdDeadline } : {}),
    ...(input.notes ? { _notes: input.notes } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function issueTicketFromBooking(input: {
  orgId: string;
  bookingId: string;
  supplierBaseFare: number;
  supplierTax: number;
  supplierFee: number;
  serviceCharge: number;
  discount: number;
  directExpense: number;
  sellingPrice: number;
  issueDate?: string;
  remarks?: string;
}) {
  const { data, error } = await supabase.rpc("issue_ticket_from_booking", {
    _org: input.orgId,
    _booking_id: input.bookingId,
    _supplier_base_fare: input.supplierBaseFare,
    _supplier_tax: input.supplierTax,
    _supplier_fee: input.supplierFee,
    _service_charge: input.serviceCharge,
    _discount: input.discount,
    _direct_expense: input.directExpense,
    _selling_price: input.sellingPrice,
    ...(input.issueDate ? { _issue_date: input.issueDate } : {}),
    ...(input.remarks ? { _remarks: input.remarks } : {}),
  });
  if (error) throw error;
  return data as string;
}
