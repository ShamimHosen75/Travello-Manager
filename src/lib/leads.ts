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
