import { supabase } from "@/integrations/supabase/client";

export type LeadSource = "whatsapp" | "meta_ads" | "meta_leads" | "manual";
export type LeadStatus = "new" | "contacted" | "qualified" | "converted" | "lost";

export type LeadRow = {
  id: string;
  source: LeadSource;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  campaign_name: string | null;
  ad_name: string | null;
  form_name: string | null;
  message: string | null;
  status: LeadStatus;
  received_at: string;
};

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  whatsapp: "WhatsApp",
  meta_ads: "Meta Ads",
  meta_leads: "Meta lead form",
  manual: "Added by hand",
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  converted: "Converted",
  lost: "Lost",
};

export function leadsQuery(orgId: string | undefined) {
  return {
    queryKey: ["marketing-leads", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<LeadRow[]> => {
      const { data, error } = await supabase
        .from("marketing_leads")
        .select(
          "id, source, full_name, phone, email, campaign_name, ad_name, form_name, message, status, received_at",
        )
        .eq("organization_id", orgId!)
        .order("received_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as LeadRow[];
    },
  };
}

export async function setLeadStatus(leadId: string, status: LeadStatus) {
  const { error } = await supabase.from("marketing_leads").update({ status }).eq("id", leadId);
  if (error) throw error;
}

export type LeadFilters = { source?: LeadSource | "all"; search?: string };

export function leadsListQuery(orgId: string | undefined, filters: LeadFilters = {}) {
  return {
    queryKey: [
      "marketing-leads-list",
      orgId,
      filters.source ?? "all",
      filters.search ?? "",
    ] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<LeadRow[]> => {
      let q = supabase
        .from("marketing_leads")
        .select(
          "id, source, full_name, phone, email, campaign_name, ad_name, form_name, message, status, received_at",
        )
        .eq("organization_id", orgId!)
        .order("received_at", { ascending: false })
        .limit(300);
      if (filters.source && filters.source !== "all") q = q.eq("source", filters.source);
      if (filters.search) {
        const s = filters.search;
        q = q.or(
          `full_name.ilike.%${s}%,phone.ilike.%${s}%,email.ilike.%${s}%,campaign_name.ilike.%${s}%,message.ilike.%${s}%`,
        );
      }
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as LeadRow[];
    },
  };
}

/** Group leads by campaign (or ad) name for the campaign and Meta Ads pages. */
export type LeadGroup = {
  name: string;
  total: number;
  newCount: number;
  converted: number;
  lastAt: string;
};

export function groupLeads(rows: LeadRow[], key: "campaign_name" | "ad_name"): LeadGroup[] {
  const map = new Map<string, LeadGroup>();
  for (const row of rows) {
    const name = row[key] ?? "Not attributed";
    const group = map.get(name) ?? {
      name,
      total: 0,
      newCount: 0,
      converted: 0,
      lastAt: row.received_at,
    };
    group.total += 1;
    if (row.status === "new") group.newCount += 1;
    if (row.status === "converted") group.converted += 1;
    if (row.received_at > group.lastAt) group.lastAt = row.received_at;
    map.set(name, group);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

export function leadsBySource(rows: LeadRow[]): Record<LeadSource, number> {
  const out: Record<LeadSource, number> = { whatsapp: 0, meta_ads: 0, meta_leads: 0, manual: 0 };
  for (const row of rows) out[row.source] += 1;
  return out;
}
