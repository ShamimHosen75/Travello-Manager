import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type LeadSource = "whatsapp" | "meta_ads" | "meta_leads" | "manual";

/**
 * Resolve which organization a webhook delivery belongs to. External providers
 * do not know about our tenants, so we use the agency that marked the provider
 * as connected in Administration → Integrations.
 */
export async function resolveOrgForProvider(provider: string): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("integrations")
    .select("organization_id")
    .eq("provider", provider)
    .eq("is_connected", true)
    .order("connected_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return data?.organization_id ?? null;
}

export async function recordDelivery(input: {
  provider: string;
  deliveryId: string | null;
  event: string | null;
  payload: unknown;
  organizationId: string | null;
}): Promise<"stored" | "duplicate"> {
  const { error } = await supabaseAdmin.from("marketing_webhook_events").insert({
    provider: input.provider,
    delivery_id: input.deliveryId,
    event: input.event,
    payload: input.payload as never,
    organization_id: input.organizationId,
  });
  if (error) {
    if (error.code === "23505" || error.code === "23305" || error.code === "23000")
      return "duplicate";
    if (error.message.includes("duplicate key")) return "duplicate";
    throw error;
  }
  return "stored";
}

export async function upsertLead(input: {
  organizationId: string;
  source: LeadSource;
  externalId: string | null;
  fullName?: string | null;
  phone?: string | null;
  email?: string | null;
  campaignName?: string | null;
  adName?: string | null;
  formName?: string | null;
  message?: string | null;
  raw?: unknown;
  receivedAt?: string;
}) {
  const row = {
    organization_id: input.organizationId,
    source: input.source,
    external_id: input.externalId,
    full_name: input.fullName ?? null,
    phone: input.phone ?? null,
    email: input.email ?? null,
    campaign_name: input.campaignName ?? null,
    ad_name: input.adName ?? null,
    form_name: input.formName ?? null,
    message: input.message ?? null,
    raw: (input.raw ?? null) as never,
    ...(input.receivedAt ? { received_at: input.receivedAt } : {}),
  };

  if (input.externalId) {
    const { error } = await supabaseAdmin
      .from("marketing_leads")
      .upsert(row, { onConflict: "organization_id,source,external_id", ignoreDuplicates: true });
    if (error) throw error;
    return;
  }
  const { error } = await supabaseAdmin.from("marketing_leads").insert(row);
  if (error) throw error;
}
