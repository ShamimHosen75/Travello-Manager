import { supabase } from "@/integrations/supabase/client";
import { createSampleRecord } from "@/lib/mock/mock-store";
import { DEFAULT_SOCIAL_LINKS } from "@/lib/mock/settings.mock";

/* ---------------- organization profile (live) ---------------- */

export type OrgProfile = {
  id: string;
  name: string;
  legal_name: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  country: string | null;
  timezone: string;
  base_currency: string;
  invoice_prefix: string;
  fy_start_month: number;
};

export function orgProfileQuery(orgId: string | undefined) {
  return {
    queryKey: ["org-profile", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<OrgProfile> => {
      const { data, error } = await supabase
        .from("organizations")
        .select(
          "id, name, legal_name, email, phone, website, address, country, timezone, base_currency, invoice_prefix, fy_start_month",
        )
        .eq("id", orgId!)
        .single();
      if (error) throw error;
      return data as OrgProfile;
    },
  };
}

export type OrgProfileInput = Pick<
  OrgProfile,
  "name" | "legal_name" | "email" | "phone" | "website" | "address" | "country"
>;

/** Allowed by the "settings managers update org" row policy. */
export async function updateOrgProfile(orgId: string, input: OrgProfileInput) {
  const { error } = await supabase
    .from("organizations")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", orgId);
  if (error) throw error;
}

export function branchesQuery(orgId: string | undefined) {
  return {
    queryKey: ["branches", orgId] as const,
    enabled: !!orgId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("id, name, code, is_active")
        .eq("organization_id", orgId!)
        .order("name");
      if (error) throw error;
      return data;
    },
  };
}

/* ---------------- social links (sample) ---------------- */

export type SocialLinks = {
  facebook: string;
  instagram: string;
  youtube: string;
  tiktok: string;
  whatsapp: string;
};

const socialStore = createSampleRecord<SocialLinks>("social-links", () => DEFAULT_SOCIAL_LINKS);

export function socialLinksQuery(orgId: string | undefined) {
  return {
    queryKey: ["social-links", orgId] as const,
    enabled: !!orgId,
    queryFn: () => socialStore.get(orgId!),
  };
}

export const saveSocialLinks = (orgId: string, links: SocialLinks) =>
  socialStore.save(orgId, links);
