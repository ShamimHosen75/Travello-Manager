import { createSampleCollection } from "@/lib/mock/mock-store";
import { seedQuotations } from "@/lib/mock/catalogue.mock";

export type QuoteService = "air" | "visa" | "package" | "hotel" | "umrah";
export type QuoteStatus = "draft" | "sent" | "accepted" | "declined" | "expired";

export const QUOTE_SERVICE_LABELS: Record<QuoteService, string> = {
  air: "Air ticket",
  visa: "Visa",
  package: "Tour package",
  hotel: "Hotel",
  umrah: "Umrah / Hajj",
};

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  declined: "Declined",
  expired: "Expired",
};

export type QuoteItem = { description: string; qty: number; unit_price: number };

export type Quotation = {
  id: string;
  quote_no: string;
  client_id: string | null;
  client_name: string;
  service: QuoteService;
  title: string;
  destination: string;
  travel_date: string | null;
  pax: number;
  valid_until: string;
  status: QuoteStatus;
  items: QuoteItem[];
  discount: number;
  notes: string;
  created_at: string;
};

export function quoteTotal(q: Pick<Quotation, "items" | "discount">) {
  const subtotal = q.items.reduce((s, i) => s + i.qty * i.unit_price, 0);
  return { subtotal, total: Math.max(0, subtotal - q.discount) };
}

/** A sent quotation past its valid-until date counts as expired. */
export function effectiveStatus(
  q: Pick<Quotation, "status" | "valid_until">,
  today: string,
): QuoteStatus {
  return q.status === "sent" && q.valid_until < today ? "expired" : q.status;
}

export function nextQuoteNo(existing: Pick<Quotation, "quote_no">[], year: number) {
  const prefix = `QT-${year}-`;
  const max = existing
    .map((q) => (q.quote_no.startsWith(prefix) ? Number(q.quote_no.slice(prefix.length)) : 0))
    .reduce((a, b) => Math.max(a, b), 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

const store = createSampleCollection<Quotation>("quotations", seedQuotations);

export function quotationsQuery(orgId: string | undefined) {
  return {
    queryKey: ["quotations", orgId] as const,
    enabled: !!orgId,
    queryFn: () => store.list(orgId!),
  };
}

export function quotationQuery(orgId: string | undefined, id: string) {
  return {
    queryKey: ["quotations", orgId, id] as const,
    enabled: !!orgId,
    queryFn: () => store.get(orgId!, id),
  };
}

export const createQuotation = (orgId: string, q: Omit<Quotation, "id">) => store.create(orgId, q);
export const updateQuotation = (orgId: string, id: string, patch: Partial<Quotation>) =>
  store.update(orgId, id, patch);
export const deleteQuotation = (orgId: string, id: string) => store.remove(orgId, id);
