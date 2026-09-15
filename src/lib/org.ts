import { supabase } from "@/integrations/supabase/client";

export type Membership = {
  id: string;
  organization_id: string;
  organization: {
    id: string;
    name: string;
    base_currency: string;
    country: string | null;
    status: string;
    invoice_prefix: string;
  };
  role: { name: string; slug: string };
  permissions: string[];
};

export async function fetchMembership(): Promise<Membership | null> {
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return null;

  const { data, error } = await supabase
    .from("org_members")
    .select(
      "id, organization_id, organizations(id, name, base_currency, country, status, invoice_prefix), roles(name, slug, role_permissions(permission_code))",
    )
    .eq("user_id", user.id)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data || !data.organizations || !data.roles) return null;

  const roles = data.roles as unknown as {
    name: string;
    slug: string;
    role_permissions: { permission_code: string }[] | null;
  };

  return {
    id: data.id,
    organization_id: data.organization_id,
    organization: data.organizations as Membership["organization"],
    role: { name: roles.name, slug: roles.slug },
    permissions: (roles.role_permissions ?? []).map((p) => p.permission_code),
  };
}

export const membershipQuery = {
  queryKey: ["membership"] as const,
  queryFn: fetchMembership,
  staleTime: 30_000,
};

export function can(membership: Membership | null | undefined, code: string) {
  return !!membership?.permissions.includes(code);
}

export async function createOrganization(name: string, fullName: string) {
  const { data, error } = await supabase.rpc("create_organization", {
    _name: name,
    _full_name: fullName,
  });
  if (error) throw error;
  return data as string;
}
