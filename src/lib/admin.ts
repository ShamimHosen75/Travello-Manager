import { supabase } from "@/integrations/supabase/client";

/* ---------------- members ---------------- */

export type MemberRow = {
  id: string;
  user_id: string;
  role_id: string;
  branch_id: string | null;
  is_active: boolean;
  created_at: string;
  roles: { id: string; name: string; slug: string; is_system: boolean } | null;
  branches: { id: string; name: string } | null;
  profiles: {
    id: string;
    full_name: string | null;
    email: string | null;
    phone: string | null;
  } | null;
};

export function membersQuery(orgId: string | undefined) {
  return {
    queryKey: ["admin-members", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<MemberRow[]> => {
      const { data, error } = await supabase
        .from("org_members")
        .select(
          "id, user_id, role_id, branch_id, is_active, created_at, roles(id, name, slug, is_system), branches(id, name)",
        )
        .eq("organization_id", orgId!)
        .order("created_at");
      if (error) throw error;
      const rows = (data ?? []) as unknown as Omit<MemberRow, "profiles">[];
      if (rows.length === 0) return [];

      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, email, phone")
        .in(
          "id",
          rows.map((r) => r.user_id),
        );
      if (profileError) throw profileError;

      const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
      return rows.map((r) => ({ ...r, profiles: byId.get(r.user_id) ?? null }));
    },
  };
}

export async function setMemberRole(orgId: string, memberId: string, roleId: string) {
  const { error } = await supabase.rpc("set_member_role", {
    _org: orgId,
    _member: memberId,
    _role: roleId,
  });
  if (error) throw error;
}

export async function setMemberActive(orgId: string, memberId: string, active: boolean) {
  const { error } = await supabase.rpc("set_member_active", {
    _org: orgId,
    _member: memberId,
    _active: active,
  });
  if (error) throw error;
}

export async function setMemberBranch(orgId: string, memberId: string, branchId: string | null) {
  const { error } = await supabase.rpc("set_member_branch", {
    _org: orgId,
    _member: memberId,
    _branch: branchId as unknown as string,
  });
  if (error) throw error;
}

/* ---------------- roles & permissions ---------------- */

export type PermissionRow = { code: string; category: string; description: string | null };

export type RoleRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_system: boolean;
  role_permissions: { permission_code: string }[] | null;
};

export function permissionsQuery() {
  return {
    queryKey: ["permissions"] as const,
    queryFn: async (): Promise<PermissionRow[]> => {
      const { data, error } = await supabase
        .from("permissions")
        .select("code, category, description")
        .order("category")
        .order("code");
      if (error) throw error;
      return (data ?? []) as PermissionRow[];
    },
    staleTime: 300_000,
  };
}

export function rolesQuery(orgId: string | undefined) {
  return {
    queryKey: ["admin-roles", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<RoleRow[]> => {
      const { data, error } = await supabase
        .from("roles")
        .select("id, name, slug, description, is_system, role_permissions(permission_code)")
        .eq("organization_id", orgId!)
        .order("is_system", { ascending: false })
        .order("name");
      if (error) throw error;
      return (data ?? []) as unknown as RoleRow[];
    },
  };
}

export async function createRole(input: {
  orgId: string;
  name: string;
  description?: string;
  copyFrom?: string;
}) {
  const { data, error } = await supabase.rpc("create_role", {
    _org: input.orgId,
    _name: input.name,
    ...(input.description ? { _description: input.description } : {}),
    ...(input.copyFrom ? { _copy_from: input.copyFrom } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function setRolePermissions(orgId: string, roleId: string, codes: string[]) {
  const { error } = await supabase.rpc("set_role_permissions", {
    _org: orgId,
    _role: roleId,
    _codes: codes,
  });
  if (error) throw error;
}

export const PERMISSION_CATEGORY_LABELS: Record<string, string> = {
  accounting: "Accounting",
  clients: "Clients",
  documents: "Documents",
  expenses: "Expenses",
  invoices: "Invoices",
  packages: "Tour packages",
  payments: "Payments",
  reports: "Reports",
  settings: "Administration",
  suppliers: "Suppliers",
  tickets: "Air tickets",
  visa: "Visa",
};

/* ---------------- teams ---------------- */

export type TeamRow = {
  id: string;
  name: string;
  description: string | null;
  lead_user_id: string | null;
  branch_id: string | null;
  is_active: boolean;
  created_at: string;
  team_members: { user_id: string }[] | null;
};

export function teamsQuery(orgId: string | undefined) {
  return {
    queryKey: ["admin-teams", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<TeamRow[]> => {
      const { data, error } = await supabase
        .from("teams")
        .select(
          "id, name, description, lead_user_id, branch_id, is_active, created_at, team_members(user_id)",
        )
        .eq("organization_id", orgId!)
        .order("name");
      if (error) throw error;
      return (data ?? []) as unknown as TeamRow[];
    },
  };
}

export async function createTeam(input: {
  orgId: string;
  name: string;
  description: string | null;
  leadUserId: string | null;
  memberIds: string[];
}) {
  const { data, error } = await supabase
    .from("teams")
    .insert({
      organization_id: input.orgId,
      name: input.name,
      description: input.description,
      lead_user_id: input.leadUserId,
    })
    .select("id")
    .single();
  if (error) throw error;
  await setTeamMembers(data.id, input.memberIds);
  return data.id;
}

export async function updateTeam(input: {
  teamId: string;
  name: string;
  description: string | null;
  leadUserId: string | null;
  isActive: boolean;
  memberIds: string[];
}) {
  const { error } = await supabase
    .from("teams")
    .update({
      name: input.name,
      description: input.description,
      lead_user_id: input.leadUserId,
      is_active: input.isActive,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.teamId);
  if (error) throw error;
  await setTeamMembers(input.teamId, input.memberIds);
}

export async function setTeamMembers(teamId: string, userIds: string[]) {
  const { error: delError } = await supabase.from("team_members").delete().eq("team_id", teamId);
  if (delError) throw delError;
  if (userIds.length === 0) return;
  const { error } = await supabase
    .from("team_members")
    .insert(userIds.map((user_id) => ({ team_id: teamId, user_id })));
  if (error) throw error;
}

export async function deleteTeam(teamId: string) {
  const { error } = await supabase.from("teams").delete().eq("id", teamId);
  if (error) throw error;
}

/* ---------------- integrations ---------------- */

export type IntegrationDef = {
  provider: string;
  name: string;
  category: string;
  description: string;
};

export const INTEGRATION_CATALOGUE: IntegrationDef[] = [
  {
    provider: "whatsapp",
    name: "WhatsApp Business",
    category: "Messaging",
    description: "Two-way messaging with clients about bookings and documents.",
  },
  {
    provider: "meta_ads",
    name: "Meta Ads",
    category: "Marketing",
    description: "Ad spend, reach and results from your Facebook and Instagram campaigns.",
  },
  {
    provider: "meta_leads",
    name: "Meta Leads",
    category: "Marketing",
    description: "Pull enquiries from Facebook and Instagram lead forms into your workspace.",
  },
  {
    provider: "social_overview",
    name: "Social overview",
    category: "Marketing",
    description: "Page followers, posts and engagement across your social accounts.",
  },
  {
    provider: "campaigns",
    name: "Campaigns",
    category: "Marketing",
    description: "Track your marketing campaigns and the bookings they bring in.",
  },
  {
    provider: "email",
    name: "Transactional email",
    category: "Operations",
    description: "Invoice delivery, receipts, reminders and alerts.",
  },
  {
    provider: "sms",
    name: "SMS gateway",
    category: "Messaging",
    description: "Ticket and visa status updates by text message.",
  },
  {
    provider: "payments",
    name: "Online payments",
    category: "Finance",
    description: "Collect invoice payments by card or mobile wallet.",
  },
  {
    provider: "gds",
    name: "GDS / airline feed",
    category: "Ticketing",
    description: "Import bookings and fares from your GDS.",
  },
  {
    provider: "storage",
    name: "Cloud storage",
    category: "Files",
    description: "Keep passports, visas and vouchers in your own storage.",
  },
];

export type IntegrationRow = {
  id: string;
  provider: string;
  is_connected: boolean;
  connected_at: string | null;
  config: unknown;
};

export function integrationsQuery(orgId: string | undefined) {
  return {
    queryKey: ["admin-integrations", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<IntegrationRow[]> => {
      const { data, error } = await supabase
        .from("integrations")
        .select("id, provider, is_connected, connected_at, config")
        .eq("organization_id", orgId!);
      if (error) throw error;
      return (data ?? []) as IntegrationRow[];
    },
  };
}

export async function setIntegrationConnected(orgId: string, provider: string, connected: boolean) {
  const { data: existing } = await supabase
    .from("integrations")
    .select("id")
    .eq("organization_id", orgId)
    .eq("provider", provider)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("integrations")
      .update({
        is_connected: connected,
        connected_at: connected ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
    if (error) throw error;
    return;
  }

  const { error } = await supabase.from("integrations").insert({
    organization_id: orgId,
    provider,
    is_connected: connected,
    connected_at: connected ? new Date().toISOString() : null,
  });
  if (error) throw error;
}

/* ---------------- api keys & webhooks ---------------- */

export type ApiKeyRow = {
  id: string;
  name: string;
  environment: string;
  key_prefix: string;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

export function apiKeysQuery(orgId: string | undefined) {
  return {
    queryKey: ["admin-api-keys", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<ApiKeyRow[]> => {
      const { data, error } = await supabase
        .from("api_keys")
        .select("id, name, environment, key_prefix, last_used_at, revoked_at, created_at")
        .eq("organization_id", orgId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ApiKeyRow[];
    },
  };
}

export async function createApiKey(orgId: string, name: string, environment: "live" | "test") {
  const { data, error } = await supabase.rpc("create_api_key", {
    _org: orgId,
    _name: name,
    _environment: environment,
  });
  if (error) throw error;
  return data as string;
}

export async function revokeApiKey(orgId: string, keyId: string) {
  const { error } = await supabase.rpc("revoke_api_key", { _org: orgId, _key_id: keyId });
  if (error) throw error;
}

export type WebhookRow = {
  id: string;
  name: string;
  target_url: string;
  events: string[];
  secret: string;
  is_active: boolean;
  last_delivery_at: string | null;
  created_at: string;
};

export const WEBHOOK_EVENTS = [
  "invoice.posted",
  "payment.received",
  "ticket.issued",
  "ticket.refunded",
  "visa.status_changed",
  "package.confirmed",
  "booking.created",
  "supplier_bill.posted",
] as const;

export function webhooksQuery(orgId: string | undefined) {
  return {
    queryKey: ["admin-webhooks", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<WebhookRow[]> => {
      const { data, error } = await supabase
        .from("webhooks")
        .select("id, name, target_url, events, secret, is_active, last_delivery_at, created_at")
        .eq("organization_id", orgId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as WebhookRow[];
    },
  };
}

export async function createWebhook(input: {
  orgId: string;
  name: string;
  targetUrl: string;
  events: string[];
}) {
  const { error } = await supabase.from("webhooks").insert({
    organization_id: input.orgId,
    name: input.name,
    target_url: input.targetUrl,
    events: input.events,
  });
  if (error) throw error;
}

export async function setWebhookActive(id: string, active: boolean) {
  const { error } = await supabase
    .from("webhooks")
    .update({ is_active: active, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteWebhook(id: string) {
  const { error } = await supabase.from("webhooks").delete().eq("id", id);
  if (error) throw error;
}

/* ---------------- audit log ---------------- */

export type AuditLogRow = {
  id: string;
  user_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  new_data: unknown;
  created_at: string;
};

export function auditLogsQuery(
  orgId: string | undefined,
  filters: { search?: string; from?: string; to?: string } = {},
) {
  return {
    queryKey: [
      "admin-audit",
      orgId,
      filters.search ?? "",
      filters.from ?? "",
      filters.to ?? "",
    ] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<AuditLogRow[]> => {
      let q = supabase
        .from("audit_logs")
        .select("id, user_id, action, entity_type, entity_id, new_data, created_at")
        .eq("organization_id", orgId!)
        .order("created_at", { ascending: false })
        .limit(300);
      if (filters.search)
        q = q.or(`action.ilike.%${filters.search}%,entity_type.ilike.%${filters.search}%`);
      if (filters.from) q = q.gte("created_at", filters.from);
      if (filters.to) q = q.lte("created_at", `${filters.to}T23:59:59`);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as AuditLogRow[];
    },
  };
}

export function branchesQuery(orgId: string | undefined) {
  return {
    queryKey: ["admin-branches", orgId] as const,
    enabled: !!orgId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("id, name, code, is_active")
        .eq("organization_id", orgId!)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  };
}
