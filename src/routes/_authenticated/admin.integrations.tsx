import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can, membershipQuery } from "@/lib/org";
import { INTEGRATION_CATALOGUE, integrationsQuery, setIntegrationConnected } from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/admin/integrations")({
  head: () => ({
    meta: [
      { title: "Integrations — Travello-Manager" },
      { name: "description", content: "Outside services your agency workspace can talk to." },
      { property: "og:title", content: "Integrations — Travello-Manager" },
      {
        property: "og:description",
        content: "Connect messaging, payments, storage and GDS services.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IntegrationsPage,
});

function IntegrationsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "settings.manage");
  const rows = useQuery(integrationsQuery(orgId));
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (v: { provider: string; connected: boolean }) =>
      setIntegrationConnected(orgId!, v.provider, v.connected),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-integrations"] });
      toast.success("Integration updated");
    },
    onError: (e: Error) =>
      toast.error("Could not update the integration", { description: e.message }),
  });

  return (
    <AppShell title="Integrations">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">Integrations</h2>
          <p className="text-sm text-muted-foreground">
            Services this workspace can talk to. Marking one as connected records it for your team;
            the credentials themselves are added when you set the service up.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {INTEGRATION_CATALOGUE.map((def) => {
            const row = rows.data?.find((r) => r.provider === def.provider);
            const connected = !!row?.is_connected;
            return (
              <Card key={def.provider}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{def.name}</CardTitle>
                    <Badge variant={connected ? "secondary" : "outline"}>
                      {connected ? "Connected" : "Not connected"}
                    </Badge>
                  </div>
                  <CardDescription>{def.category}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">{def.description}</p>
                  <Button
                    className="w-full"
                    variant={connected ? "outline" : "default"}
                    disabled={!canManage || mutation.isPending}
                    onClick={() =>
                      mutation.mutate({ provider: def.provider, connected: !connected })
                    }
                  >
                    {connected ? "Disconnect" : "Connect"}
                  </Button>
                  {row?.connected_at && (
                    <p className="text-xs text-muted-foreground">
                      Connected {new Date(row.connected_at).toLocaleDateString()}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {!canManage && (
          <p className="text-xs text-muted-foreground">
            Changing integrations needs the settings permission.
          </p>
        )}
      </div>
    </AppShell>
  );
}
