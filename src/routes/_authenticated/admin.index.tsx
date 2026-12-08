import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Building2, KeyRound, ScrollText, ShieldCheck, Users, UsersRound } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { membershipQuery } from "@/lib/org";
import {
  apiKeysQuery,
  auditLogsQuery,
  branchesQuery,
  membersQuery,
  rolesQuery,
  teamsQuery,
} from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Workspace Admin — Travello-Manager" },
      {
        name: "description",
        content: "People, roles, teams and access for your travel agency workspace.",
      },
      { property: "og:title", content: "Workspace Admin — Travello-Manager" },
      { property: "og:description", content: "One place to manage your agency workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WorkspaceAdminPage,
});

function WorkspaceAdminPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;

  const members = useQuery(membersQuery(orgId));
  const roles = useQuery(rolesQuery(orgId));
  const teams = useQuery(teamsQuery(orgId));
  const branches = useQuery(branchesQuery(orgId));
  const keys = useQuery(apiKeysQuery(orgId));
  const audit = useQuery(auditLogsQuery(orgId));

  const activeMembers = members.data?.filter((m) => m.is_active).length ?? 0;

  const tiles = [
    {
      label: "People",
      value: `${activeMembers} active`,
      hint: `${members.data?.length ?? 0} in total`,
      icon: Users,
      to: "/admin/users" as const,
    },
    {
      label: "Roles",
      value: String(roles.data?.length ?? 0),
      hint: `${roles.data?.filter((r) => !r.is_system).length ?? 0} custom`,
      icon: ShieldCheck,
      to: "/admin/roles" as const,
    },
    {
      label: "Teams",
      value: String(teams.data?.length ?? 0),
      hint: `${teams.data?.filter((t) => t.is_active).length ?? 0} active`,
      icon: UsersRound,
      to: "/admin/teams" as const,
    },
    {
      label: "API keys",
      value: String(keys.data?.filter((k) => !k.revoked_at).length ?? 0),
      hint: "in use",
      icon: KeyRound,
      to: "/settings/api" as const,
    },
    {
      label: "Activity",
      value: String(audit.data?.length ?? 0),
      hint: "recent records",
      icon: ScrollText,
      to: "/admin/audit" as const,
    },
    {
      label: "Branches",
      value: String(branches.data?.length ?? 0),
      hint: "cost centres",
      icon: Building2,
      to: "/settings" as const,
    },
  ];

  return (
    <AppShell title="Workspace Admin">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">{membership?.organization.name ?? "Workspace"}</h2>
          <p className="text-sm text-muted-foreground">
            Everything about who works here and what they can reach.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {tiles.map((tile) => (
            <Link key={tile.label} to={tile.to} className="block">
              <Card className="h-full transition-colors hover:border-primary/50">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {tile.label}
                    </CardTitle>
                    <tile.icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold">{tile.value}</p>
                  <p className="text-xs text-muted-foreground">{tile.hint}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Workspace</CardTitle>
              <CardDescription>Details shared across invoices and reports.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Row label="Agency" value={membership?.organization.name} />
              <Row label="Country" value={membership?.organization.country} />
              <Row label="Base currency" value={membership?.organization.base_currency} />
              <Row label="Invoice prefix" value={membership?.organization.invoice_prefix} />
              <Row label="Your role" value={membership?.role.name} />
              <Row label="Plan status" value={membership?.organization.status} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Latest activity</CardTitle>
              <CardDescription>The last ten recorded actions in this workspace.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {audit.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : audit.data && audit.data.length > 0 ? (
                audit.data.slice(0, 10).map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between rounded-md border px-3 py-2"
                  >
                    <span className="truncate">{row.action}</span>
                    <Badge variant="outline" className="shrink-0">
                      {new Date(row.created_at).toLocaleString()}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground">Nothing recorded yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-center justify-between border-b pb-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value ?? "—"}</span>
    </div>
  );
}
