import { supabase } from "@/integrations/supabase/client";
import { localDateISO } from "@/lib/utils";

export type PassengerListRow = {
  id: string;
  full_name: string;
  title: string | null;
  gender: string | null;
  dob: string | null;
  nationality: string | null;
  passport_no: string | null;
  passport_expiry: string | null;
  is_active: boolean;
  client_id: string;
  client_name: string;
  client_code: string;
};

export type PassportState = "missing" | "expired" | "expiring" | "valid";

/** Six months is the validity most countries ask for on arrival. */
export function passportState(expiry: string | null, today = localDateISO()): PassportState {
  if (!expiry) return "missing";
  if (expiry < today) return "expired";
  if (expiry <= localDateISO(180, new Date(`${today}T12:00:00`))) return "expiring";
  return "valid";
}

export const PASSPORT_STATE_LABELS: Record<PassportState, string> = {
  missing: "No passport",
  expired: "Expired",
  expiring: "Expires within 6 months",
  valid: "Valid",
};

const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export function allPassengersQuery(orgId: string | undefined) {
  return {
    queryKey: ["all-passengers", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<PassengerListRow[]> => {
      const { data, error } = await supabase
        .from("passengers")
        .select(
          "id, full_name, title, gender, dob, nationality, passport_no, passport_expiry, is_active, client_id, clients!inner(name, client_code)",
        )
        .eq("organization_id", orgId!)
        .order("full_name")
        .limit(2000);
      if (error) throw error;
      return (data ?? []).map((p) => {
        const client = one(p.clients);
        return {
          ...p,
          client_name: client?.name ?? "",
          client_code: client?.client_code ?? "",
        } as PassengerListRow;
      });
    },
  };
}
