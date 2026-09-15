import { supabase } from "@/integrations/supabase/client";
import type { CabinClass, TripType } from "@/lib/tickets";

export type AirlineRow = {
  id: string;
  name: string;
  iata_code: string | null;
  icao_code: string | null;
  country: string | null;
  default_supplier_id: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  suppliers?: { name: string } | null;
};

export type AirlineFareRow = {
  id: string;
  airline_id: string;
  origin: string;
  destination: string;
  cabin_class: CabinClass;
  trip_type: TripType;
  supplier_base_fare: number;
  supplier_tax: number;
  supplier_fee: number;
  selling_price: number;
  currency: string;
  is_active: boolean;
};

const AIRLINE_COLUMNS =
  "id, name, iata_code, icao_code, country, default_supplier_id, notes, is_active, created_at";
const FARE_COLUMNS =
  "id, airline_id, origin, destination, cabin_class, trip_type, supplier_base_fare, supplier_tax, supplier_fee, selling_price, currency, is_active";

export function airlinesQuery(orgId: string | undefined, search = "") {
  return {
    queryKey: ["airlines", orgId, search] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<AirlineRow[]> => {
      let q = supabase
        .from("airlines")
        .select(`${AIRLINE_COLUMNS}, suppliers:default_supplier_id(name)`)
        .eq("organization_id", orgId!)
        .order("name", { ascending: true })
        .limit(300);
      const term = search.trim();
      if (term) q = q.or(`name.ilike.%${term}%,iata_code.ilike.%${term}%,country.ilike.%${term}%`);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as AirlineRow[];
    },
  };
}

export function airlineQuery(orgId: string | undefined, airlineId: string) {
  return {
    queryKey: ["airline", orgId, airlineId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<AirlineRow | null> => {
      const { data, error } = await supabase
        .from("airlines")
        .select(`${AIRLINE_COLUMNS}, suppliers:default_supplier_id(name)`)
        .eq("organization_id", orgId!)
        .eq("id", airlineId)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as unknown as AirlineRow | null;
    },
  };
}

export function airlineFaresQuery(orgId: string | undefined, airlineId?: string) {
  return {
    queryKey: ["airline-fares", orgId, airlineId ?? "all"] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<AirlineFareRow[]> => {
      let q = supabase
        .from("airline_fares")
        .select(FARE_COLUMNS)
        .eq("organization_id", orgId!)
        .eq("is_active", true)
        .order("origin", { ascending: true })
        .order("destination", { ascending: true })
        .limit(500);
      if (airlineId) q = q.eq("airline_id", airlineId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as AirlineFareRow[];
    },
  };
}

export async function createAirline(input: {
  orgId: string;
  name: string;
  iataCode?: string;
  icaoCode?: string;
  country?: string;
  defaultSupplierId?: string;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc("create_airline", {
    _org: input.orgId,
    _name: input.name,
    ...(input.iataCode ? { _iata_code: input.iataCode } : {}),
    ...(input.icaoCode ? { _icao_code: input.icaoCode } : {}),
    ...(input.country ? { _country: input.country } : {}),
    ...(input.defaultSupplierId ? { _default_supplier_id: input.defaultSupplierId } : {}),
    ...(input.notes ? { _notes: input.notes } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function upsertAirlineFare(input: {
  orgId: string;
  airlineId: string;
  origin: string;
  destination: string;
  cabinClass: CabinClass;
  tripType: TripType;
  supplierBaseFare: number;
  supplierTax: number;
  supplierFee: number;
  sellingPrice: number;
}) {
  const { data, error } = await supabase.rpc("upsert_airline_fare", {
    _org: input.orgId,
    _airline_id: input.airlineId,
    _origin: input.origin,
    _destination: input.destination,
    _cabin_class: input.cabinClass,
    _trip_type: input.tripType,
    _supplier_base_fare: input.supplierBaseFare,
    _supplier_tax: input.supplierTax,
    _supplier_fee: input.supplierFee,
    _selling_price: input.sellingPrice,
  });
  if (error) throw error;
  return data as string;
}

/** Find the saved standard fare that matches a route, class and trip type. */
export function matchFare(
  fares: AirlineFareRow[] | undefined,
  criteria: { origin: string; destination: string; cabinClass: CabinClass; tripType: TripType },
): AirlineFareRow | undefined {
  const origin = criteria.origin.trim().toUpperCase();
  const destination = criteria.destination.trim().toUpperCase();
  if (!origin || !destination) return undefined;
  return (fares ?? []).find(
    (f) =>
      f.origin === origin &&
      f.destination === destination &&
      f.cabin_class === criteria.cabinClass &&
      f.trip_type === criteria.tripType,
  );
}
