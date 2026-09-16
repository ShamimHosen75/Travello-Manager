import { supabase } from "@/integrations/supabase/client";

export type ClientRow = {
  id: string;
  client_code: string;
  type: "individual" | "corporate" | "agent" | "sub_agent";
  name: string;
  company: string | null;
  phone: string | null;
  email: string | null;
  country: string | null;
  opening_balance: number;
  credit_limit: number;
  status: "active" | "inactive" | "blocked";
  created_at: string;
};

export type PassengerRow = {
  id: string;
  client_id: string;
  title: string | null;
  full_name: string;
  dob: string | null;
  gender: string | null;
  nationality: string | null;
  passport_no: string | null;
  passport_issue: string | null;
  passport_expiry: string | null;
  is_active: boolean;
};

export type TicketRow = {
  id: string;
  ticket_no: string;
  pnr: string | null;
  client_id: string;
  passenger_id: string | null;
  airline_name: string | null;
  origin: string | null;
  destination: string | null;
  trip_type: "oneway" | "round" | "multicity";
  issue_date: string;
  departure_date: string | null;
  supplier_cost: number;
  service_charge: number;
  discount: number;
  selling_price: number;
  profit: number;
  currency: string;
  status: string;
};

export const CLIENT_TYPE_LABELS: Record<ClientRow["type"], string> = {
  individual: "Individual",
  corporate: "Corporate",
  agent: "Agent",
  sub_agent: "Sub-agent",
};

export function clientsQuery(orgId: string | undefined, search: string) {
  return {
    queryKey: ["clients", orgId, search] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<ClientRow[]> => {
      let q = supabase
        .from("clients")
        .select(
          "id, client_code, type, name, company, phone, email, country, opening_balance, credit_limit, status, created_at",
        )
        .eq("organization_id", orgId!)
        .order("created_at", { ascending: false })
        .limit(100);
      const term = search.trim();
      if (term) {
        q = q.or(
          `name.ilike.%${term}%,client_code.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%,company.ilike.%${term}%`,
        );
      }
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as ClientRow[];
    },
  };
}

export function clientQuery(orgId: string | undefined, clientId: string) {
  return {
    queryKey: ["client", orgId, clientId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<ClientRow | null> => {
      const { data, error } = await supabase
        .from("clients")
        .select(
          "id, client_code, type, name, company, phone, email, country, opening_balance, credit_limit, status, created_at",
        )
        .eq("organization_id", orgId!)
        .eq("id", clientId)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as ClientRow | null;
    },
  };
}

export function passengersQuery(orgId: string | undefined, clientId: string) {
  return {
    queryKey: ["passengers", orgId, clientId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<PassengerRow[]> => {
      const { data, error } = await supabase
        .from("passengers")
        .select(
          "id, client_id, title, full_name, dob, gender, nationality, passport_no, passport_issue, passport_expiry, is_active",
        )
        .eq("organization_id", orgId!)
        .eq("client_id", clientId)
        .order("full_name");
      if (error) throw error;
      return (data ?? []) as PassengerRow[];
    },
  };
}

export function ticketsQuery(orgId: string | undefined, clientId?: string) {
  return {
    queryKey: ["tickets", orgId, clientId ?? "all"] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<TicketRow[]> => {
      let q = supabase
        .from("tickets")
        .select(
          "id, ticket_no, pnr, client_id, passenger_id, airline_name, origin, destination, trip_type, issue_date, departure_date, supplier_cost, service_charge, discount, selling_price, profit, currency, status",
        )
        .eq("organization_id", orgId!)
        .order("issue_date", { ascending: false })
        .limit(100);
      if (clientId) q = q.eq("client_id", clientId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as TicketRow[];
    },
  };
}

export async function createClient(input: {
  orgId: string;
  name: string;
  type: ClientRow["type"];
  phone?: string;
  email?: string;
  company?: string;
  address?: string;
  country?: string;
  openingBalance?: number;
  creditLimit?: number;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("create_client", {
    _org: input.orgId,
    _name: input.name,
    _type: input.type,
    _opening_balance: input.openingBalance ?? 0,
    _credit_limit: input.creditLimit ?? 0,
    ...(input.phone ? { _phone: input.phone } : {}),
    ...(input.email ? { _email: input.email } : {}),
    ...(input.company ? { _company: input.company } : {}),
    ...(input.address ? { _address: input.address } : {}),
    ...(input.country ? { _country: input.country } : {}),
    ...(input.notes ? { _notes: input.notes } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function createPassenger(input: {
  orgId: string;
  clientId: string;
  fullName: string;
  title?: string;
  gender?: string;
  nationality?: string;
  dob?: string;
  passportNo?: string;
  passportIssue?: string;
  passportExpiry?: string;
}) {
  const { data, error } = await supabase
    .from("passengers")
    .insert({
      organization_id: input.orgId,
      client_id: input.clientId,
      full_name: input.fullName,
      title: input.title || null,
      gender: input.gender || null,
      nationality: input.nationality || null,
      dob: input.dob || null,
      passport_no: input.passportNo || null,
      passport_issue: input.passportIssue || null,
      passport_expiry: input.passportExpiry || null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function createTicketQuick(input: {
  orgId: string;
  clientId: string;
  passengerId?: string | null;
  pnr?: string;
  airlineName?: string;
  origin?: string;
  destination?: string;
  tripType: TicketRow["trip_type"];
  departureDate?: string;
  supplierCost: number;
  serviceCharge: number;
  discount: number;
  sellingPrice: number;
  remarks?: string;
}) {
  const { data, error } = await supabase.rpc("create_ticket_quick", {
    _org: input.orgId,
    _client_id: input.clientId,
    _trip_type: input.tripType,
    _supplier_cost: input.supplierCost,
    _service_charge: input.serviceCharge,
    _discount: input.discount,
    _selling_price: input.sellingPrice,
    ...(input.passengerId ? { _passenger_id: input.passengerId } : {}),
    ...(input.pnr ? { _pnr: input.pnr } : {}),
    ...(input.airlineName ? { _airline_name: input.airlineName } : {}),
    ...(input.origin ? { _origin: input.origin } : {}),
    ...(input.destination ? { _destination: input.destination } : {}),
    ...(input.departureDate ? { _departure_date: input.departureDate } : {}),
    ...(input.remarks ? { _remarks: input.remarks } : {}),
  });
  if (error) throw error;
  return data as string;
}

export function money(value: number | string, currency = "BDT") {
  const n = typeof value === "string" ? Number(value) : value;
  return `${currency} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export type ClientLedgerRow = {
  client_id: string;
  client_code: string;
  name: string;
  type: ClientRow["type"];
  status: ClientRow["status"];
  credit_limit: number;
  invoiced: number;
  invoice_count: number;
  received: number;
  payment_count: number;
  credit: number;
  due: number;
  balance: number;
};

export type PartyStatementRow = {
  entry_id: string;
  entry_no: string;
  entry_date: string;
  memo: string | null;
  source_type: string | null;
  status: string;
  account_code: string;
  account_name: string;
  debit: number;
  credit: number;
  amount: number;
};

const STATEMENT_COLUMNS =
  "entry_id, entry_no, entry_date, memo, source_type, status, account_code, account_name, debit, credit, amount";

export function clientLedgerQuery(orgId: string | undefined, search: string) {
  return {
    queryKey: ["client-ledger", orgId, search] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<ClientLedgerRow[]> => {
      let q = supabase
        .from("v_client_ledger")
        .select(
          "client_id, client_code, name, type, status, credit_limit, invoiced, invoice_count, received, payment_count, credit, due, balance",
        )
        .eq("organization_id", orgId!)
        .order("name")
        .limit(300);
      const term = search.trim();
      if (term) q = q.or(`name.ilike.%${term}%,client_code.ilike.%${term}%`);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as ClientLedgerRow[];
    },
  };
}

export function clientStatementQuery(orgId: string | undefined, clientId: string | undefined) {
  return {
    queryKey: ["client-statement", orgId, clientId] as const,
    enabled: !!orgId && !!clientId,
    queryFn: async (): Promise<PartyStatementRow[]> => {
      const { data, error } = await supabase
        .from("v_client_statement")
        .select(STATEMENT_COLUMNS)
        .eq("organization_id", orgId!)
        .eq("client_id", clientId!)
        .order("entry_date")
        .order("entry_no")
        .limit(500);
      if (error) throw error;
      return (data ?? []) as unknown as PartyStatementRow[];
    },
  };
}
