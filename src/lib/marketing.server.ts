import { webhookSql } from "@/integrations/neon/webhook-db.server";

export type LeadSource = "whatsapp" | "meta_ads" | "meta_leads" | "manual";

/**
 * Resolve which organization a webhook delivery belongs to. External providers
 * do not know about our tenants, so we use the agency that marked the provider
 * as connected in Administration → Integrations.
 */
export async function resolveOrgForProvider(provider: string): Promise<string | null> {
  const rows = (await webhookSql()`select public.webhook_resolve_org(${provider}) as id`) as {
    id: string | null;
  }[];
  return rows[0]?.id ?? null;
}

export async function recordDelivery(input: {
  provider: string;
  deliveryId: string | null;
  event: string | null;
  payload: unknown;
  organizationId: string | null;
}): Promise<"stored" | "duplicate"> {
  const rows = (await webhookSql()`
    select public.webhook_record_delivery(
      ${input.provider}, ${input.deliveryId}, ${input.event},
      ${JSON.stringify(input.payload ?? null)}::jsonb, ${input.organizationId}
    ) as result`) as { result: "stored" | "duplicate" }[];
  return rows[0]?.result === "duplicate" ? "duplicate" : "stored";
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
  await webhookSql()`
    select public.webhook_upsert_lead(
      ${input.organizationId}, ${input.source}::public.lead_source, ${input.externalId},
      ${input.fullName ?? null}, ${input.phone ?? null}, ${input.email ?? null},
      ${input.campaignName ?? null}, ${input.adName ?? null}, ${input.formName ?? null},
      ${input.message ?? null}, ${JSON.stringify(input.raw ?? null)}::jsonb,
      ${input.receivedAt ?? null}::timestamptz
    )`;
}
