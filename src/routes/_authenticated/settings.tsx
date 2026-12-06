import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Laptop, Moon, Sun } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useTheme, type ThemePreference } from "@/components/theme-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Travello-Manager" },
      {
        name: "description",
        content: "Company details, branches, roles and permissions for your agency.",
      },
      { property: "og:title", content: "Settings — Travello-Manager" },
      {
        property: "og:description",
        content: "Manage company profile, branches, roles and permissions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const { theme, setTheme } = useTheme();

  const roles = useQuery({
    queryKey: ["roles", orgId],
    enabled: !!orgId,
    queryFn: async () => {
      if (!orgId) return [];
      const { data, error } = await supabase
        .from("roles")
        .select("id, name, slug, is_system, role_permissions(permission_code)")
        .eq("organization_id", orgId)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const branches = useQuery({
    queryKey: ["branches", orgId],
    enabled: !!orgId,
    queryFn: async () => {
      if (!orgId) return [];
      const { data, error } = await supabase
        .from("branches")
        .select("id, name, code, is_active")
        .eq("organization_id", orgId)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell title="Settings">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose how Travello-Manager looks on this device.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
              <ThemeOption
                value="light"
                label="Light"
                icon={Sun}
                selected={theme === "light"}
                onSelect={setTheme}
              />
              <ThemeOption
                value="dark"
                label="Dark"
                icon={Moon}
                selected={theme === "dark"}
                onSelect={setTheme}
              />
              <ThemeOption
                value="system"
                label="System"
                icon={Laptop}
                selected={theme === "system"}
                onSelect={setTheme}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Company</CardTitle>
            <CardDescription>Base details used across invoices and reports.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Name" value={membership?.organization.name} />
            <Row label="Country" value={membership?.organization.country} />
            <Row label="Base currency" value={membership?.organization.base_currency} />
            <Row label="Invoice prefix" value={membership?.organization.invoice_prefix} />
            <Row label="Plan status" value={membership?.organization.status} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Branches</CardTitle>
            <CardDescription>Cost centres inside one set of books.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {branches.isLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : (
              branches.data?.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-md border px-3 py-2"
                >
                  <span>{b.name}</span>
                  <Badge variant="outline">{b.code ?? "—"}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Roles &amp; permissions</CardTitle>
            <CardDescription>
              Eight standard roles, enforced by the database not just the screen.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {roles.isLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))
              : roles.data?.map((r) => (
                  <div key={r.id} className="rounded-md border p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{r.name}</span>
                      <Badge variant={r.is_system ? "secondary" : "outline"}>
                        {r.role_permissions?.length ?? 0} permissions
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {r.slug === membership?.role.slug ? "Your role" : "Standard role"}
                    </p>
                  </div>
                ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function ThemeOption({
  value,
  label,
  icon: Icon,
  selected,
  onSelect,
}: {
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
  selected: boolean;
  onSelect: (theme: ThemePreference) => void;
}) {
  return (
    <Button
      type="button"
      variant={selected ? "default" : "outline"}
      className="h-20 justify-start px-4"
      role="radio"
      aria-checked={selected}
      onClick={() => onSelect(value)}
    >
      <Icon className="size-5" />
      <span>{label}</span>
      {selected && <Check className="ml-auto size-4" aria-hidden="true" />}
    </Button>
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
