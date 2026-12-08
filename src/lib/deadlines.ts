import { supabase } from "@/integrations/supabase/client";
import { localDateISO } from "@/lib/utils";

export type DeadlineKind = "hold" | "travel" | "passport" | "invoice" | "visa";

export const DEADLINE_KIND_LABELS: Record<DeadlineKind, string> = {
  hold: "Booking hold",
  travel: "Departure",
  passport: "Passport expiry",
  invoice: "Invoice due",
  visa: "Visa decision",
};

export type Urgency = "overdue" | "today" | "soon" | "later";

export const URGENCY_LABELS: Record<Urgency, string> = {
  overdue: "Overdue",
  today: "Today",
  soon: "Next 7 days",
  later: "Later",
};

export type DeadlineItem = {
  id: string;
  kind: DeadlineKind;
  date: string;
  title: string;
  client: string;
  detail: string;
  link:
    | { to: "/bookings/$bookingId"; params: { bookingId: string } }
    | { to: "/tickets/$ticketId"; params: { ticketId: string } }
    | { to: "/clients/$clientId"; params: { clientId: string } }
    | { to: "/invoices/$invoiceId"; params: { invoiceId: string } }
    | { to: "/visa/$applicationId"; params: { applicationId: string } };
};

function dayNumber(iso: string) {
  return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86_400_000;
}

/** How pressing a date is, relative to today. A held booking's deadline is a timestamp. */
export function urgencyOf(date: string, today: string): Urgency {
  const diff = dayNumber(date.slice(0, 10)) - dayNumber(today);
  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  if (diff <= 7) return "soon";
  return "later";
}

/** Sorts soonest first. Rows without a date are dropped so one bad row can't break the list. */
export function sortDeadlines(items: DeadlineItem[]) {
  return items.filter((i) => !!i.date).sort((a, b) => a.date.localeCompare(b.date));
}

const one = <T>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export function deadlinesQuery(orgId: string | undefined) {
  return {
    queryKey: ["deadlines", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<DeadlineItem[]> => {
      const today = localDateISO();
      const in14 = localDateISO(14);
      const in180 = localDateISO(180);
      const in7 = localDateISO(7);

      const [holds, travel, passports, invoices, visas] = await Promise.all([
        supabase
          .from("bookings")
          .select("id, booking_no, hold_deadline, pnr, destination, clients!inner(name)")
          .eq("organization_id", orgId!)
          .eq("status", "held")
          .not("hold_deadline", "is", null)
          .lte("hold_deadline", `${in14}T23:59:59`)
          .limit(200),
        supabase
          .from("tickets")
          .select(
            "id, ticket_no, departure_date, origin, destination, airline_name, clients!inner(name)",
          )
          .eq("organization_id", orgId!)
          .in("status", ["booked", "issued", "reissued"])
          .gte("departure_date", today)
          .lte("departure_date", in14)
          .limit(200),
        supabase
          .from("passengers")
          .select("id, full_name, passport_no, passport_expiry, client_id, clients!inner(name)")
          .eq("organization_id", orgId!)
          .eq("is_active", true)
          .not("passport_expiry", "is", null)
          .lte("passport_expiry", in180)
          .limit(200),
        supabase
          .from("v_invoice_balances")
          .select("invoice_id, invoice_no, due_date, balance, client_id")
          .eq("organization_id", orgId!)
          .eq("status", "posted")
          .gt("balance", 0)
          .not("due_date", "is", null)
          .lte("due_date", in7)
          .limit(200),
        supabase
          .from("visa_applications")
          .select("id, application_no, country, expected_date, status, clients!inner(name)")
          .eq("organization_id", orgId!)
          .in("status", ["submitted", "in_process"])
          .not("expected_date", "is", null)
          .lte("expected_date", in7)
          .limit(200),
      ]);
      for (const r of [holds, travel, passports, invoices, visas]) if (r.error) throw r.error;

      const clientIds = [...new Set((invoices.data ?? []).map((i) => i.client_id!))];
      const clientNames = new Map<string, string>();
      if (clientIds.length) {
        const { data } = await supabase.from("clients").select("id, name").in("id", clientIds);
        for (const c of data ?? []) clientNames.set(c.id, c.name);
      }

      const items: DeadlineItem[] = [
        ...(holds.data ?? []).map((b) => ({
          id: `hold-${b.id}`,
          kind: "hold" as const,
          date: b.hold_deadline!,
          title: `${b.booking_no}${b.pnr ? ` · PNR ${b.pnr}` : ""}`,
          client: one(b.clients)?.name ?? "",
          detail: b.destination
            ? `Hold to ${b.destination} lapses unless ticketed`
            : "Hold lapses unless ticketed",
          link: { to: "/bookings/$bookingId" as const, params: { bookingId: b.id } },
        })),
        ...(travel.data ?? []).map((t) => ({
          id: `travel-${t.id}`,
          kind: "travel" as const,
          date: t.departure_date!,
          title: t.ticket_no,
          client: one(t.clients)?.name ?? "",
          detail: [t.airline_name, [t.origin, t.destination].filter(Boolean).join(" → ")]
            .filter(Boolean)
            .join(" · "),
          link: { to: "/tickets/$ticketId" as const, params: { ticketId: t.id } },
        })),
        ...(passports.data ?? []).map((p) => ({
          id: `passport-${p.id}`,
          kind: "passport" as const,
          date: p.passport_expiry!,
          title: p.full_name,
          client: one(p.clients)?.name ?? "",
          detail: p.passport_no ? `Passport ${p.passport_no}` : "Passport number missing",
          link: { to: "/clients/$clientId" as const, params: { clientId: p.client_id } },
        })),
        ...(invoices.data ?? []).map((i) => ({
          id: `invoice-${i.invoice_id}`,
          kind: "invoice" as const,
          date: i.due_date!,
          title: i.invoice_no!,
          client: clientNames.get(i.client_id!) ?? "",
          detail: `Balance ${Number(i.balance).toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
          link: { to: "/invoices/$invoiceId" as const, params: { invoiceId: i.invoice_id! } },
        })),
        ...(visas.data ?? []).map((v) => ({
          id: `visa-${v.id}`,
          kind: "visa" as const,
          date: v.expected_date!,
          title: v.application_no,
          client: one(v.clients)?.name ?? "",
          detail: `${v.country} · expected decision`,
          link: { to: "/visa/$applicationId" as const, params: { applicationId: v.id } },
        })),
      ];
      return sortDeadlines(items);
    },
  };
}
