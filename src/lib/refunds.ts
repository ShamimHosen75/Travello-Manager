import { supabase } from "@/integrations/supabase/client";

export type ChangeService = "ticket" | "visa" | "package";
export type ChangeType = "reissue" | "void" | "cancel" | "refund_request" | "refund";

export const CHANGE_TYPE_LABELS: Record<ChangeType, string> = {
  reissue: "Reissue",
  void: "Void",
  cancel: "Cancellation",
  refund_request: "Refund requested",
  refund: "Refund",
};

export const SERVICE_LABELS: Record<ChangeService, string> = {
  ticket: "Air ticket",
  visa: "Visa",
  package: "Tour package",
};

export type ChangeRow = {
  id: string;
  service: ChangeService;
  type: ChangeType;
  date: string;
  reference: string;
  client: string;
  link:
    | { to: "/tickets/$ticketId"; params: { ticketId: string } }
    | { to: "/visa/$applicationId"; params: { applicationId: string } }
    | { to: "/packages/$packageId"; params: { packageId: string } };
  customerCharge: number;
  refundable: number;
  penalty: number;
  serviceCharge: number;
  profitDelta: number;
  notes: string | null;
};

const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export function summariseChanges(rows: ChangeRow[]) {
  return rows.reduce(
    (s, r) => ({
      count: s.count + 1,
      refundable: s.refundable + r.refundable,
      penalty: s.penalty + r.penalty,
      serviceCharge: s.serviceCharge + r.serviceCharge,
      pendingRefunds: s.pendingRefunds + (r.type === "refund_request" ? 1 : 0),
    }),
    { count: 0, refundable: 0, penalty: 0, serviceCharge: 0, pendingRefunds: 0 },
  );
}

/** Every reissue, void, cancellation and refund across tickets, visas and packages. */
export function changesQuery(orgId: string | undefined) {
  return {
    queryKey: ["refunds-and-changes", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<ChangeRow[]> => {
      const [tickets, visas, packages] = await Promise.all([
        supabase
          .from("ticket_transactions")
          .select(
            "id, txn_type, txn_date, customer_charge, refundable_amount, airline_penalty, agency_service_charge, profit_delta, notes, tickets!inner(id, ticket_no, clients!inner(name))",
          )
          .eq("organization_id", orgId!)
          .in("txn_type", ["reissue", "void", "cancel", "refund_request", "refund"])
          .order("txn_date", { ascending: false })
          .limit(500),
        supabase
          .from("visa_transactions")
          .select(
            "id, txn_type, txn_date, customer_charge, refundable_amount, penalty, agency_service_charge, profit_delta, notes, visa_applications!inner(id, application_no, clients!inner(name))",
          )
          .eq("organization_id", orgId!)
          .in("txn_type", ["cancel", "refund"])
          .order("txn_date", { ascending: false })
          .limit(500),
        supabase
          .from("package_transactions")
          .select(
            "id, txn_type, txn_date, customer_charge, refundable_amount, penalty, agency_service_charge, profit_delta, notes, packages!inner(id, booking_no, title, clients!inner(name))",
          )
          .eq("organization_id", orgId!)
          .in("txn_type", ["cancel", "refund"])
          .order("txn_date", { ascending: false })
          .limit(500),
      ]);
      for (const r of [tickets, visas, packages]) if (r.error) throw r.error;

      const rows: ChangeRow[] = [
        ...(tickets.data ?? []).map((t) => {
          const ticket = one(t.tickets)!;
          return {
            id: t.id,
            service: "ticket" as const,
            type: t.txn_type as ChangeType,
            date: t.txn_date,
            reference: ticket.ticket_no,
            client: one(ticket.clients)?.name ?? "",
            link: { to: "/tickets/$ticketId" as const, params: { ticketId: ticket.id } },
            customerCharge: Number(t.customer_charge),
            refundable: Number(t.refundable_amount),
            penalty: Number(t.airline_penalty),
            serviceCharge: Number(t.agency_service_charge),
            profitDelta: Number(t.profit_delta),
            notes: t.notes,
          };
        }),
        ...(visas.data ?? []).map((v) => {
          const app = one(v.visa_applications)!;
          return {
            id: v.id,
            service: "visa" as const,
            type: v.txn_type as ChangeType,
            date: v.txn_date,
            reference: app.application_no,
            client: one(app.clients)?.name ?? "",
            link: { to: "/visa/$applicationId" as const, params: { applicationId: app.id } },
            customerCharge: Number(v.customer_charge),
            refundable: Number(v.refundable_amount),
            penalty: Number(v.penalty),
            serviceCharge: Number(v.agency_service_charge),
            profitDelta: Number(v.profit_delta),
            notes: v.notes,
          };
        }),
        ...(packages.data ?? []).map((p) => {
          const pkg = one(p.packages)!;
          return {
            id: p.id,
            service: "package" as const,
            type: p.txn_type as ChangeType,
            date: p.txn_date,
            reference: `${pkg.booking_no} · ${pkg.title}`,
            client: one(pkg.clients)?.name ?? "",
            link: { to: "/packages/$packageId" as const, params: { packageId: pkg.id } },
            customerCharge: Number(p.customer_charge),
            refundable: Number(p.refundable_amount),
            penalty: Number(p.penalty),
            serviceCharge: Number(p.agency_service_charge),
            profitDelta: Number(p.profit_delta),
            notes: p.notes,
          };
        }),
      ];
      return rows.sort((a, b) => b.date.localeCompare(a.date));
    },
  };
}
