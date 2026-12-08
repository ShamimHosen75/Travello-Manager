import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { LeadTable } from "@/components/lead-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { can, membershipQuery } from "@/lib/org";
import { leadsListQuery } from "@/lib/leads";
import { integrationsQuery } from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/marketing/whatsapp")({
  head: () => ({
    meta: [
      { title: "WhatsApp — Travello-Manager" },
      { name: "description", content: "Enquiries your agency receives on WhatsApp Business." },
      { property: "og:title", content: "WhatsApp — Travello-Manager" },
      {
        property: "og:description",
        content: "Incoming WhatsApp messages from travellers, ready for your team to follow up.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WhatsAppPage,
});

function WhatsAppPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "client.update");
  const leads = useQuery(leadsListQuery(orgId, { source: "whatsapp" }));
  const integrations = useQuery(integrationsQuery(orgId));

  const connected = !!integrations.data?.find((r) => r.provider === "whatsapp")?.is_connected;
  const rows = leads.data ?? [];
  const waiting = rows.filter((l) => l.status === "new").length;

  return (
    <AppShell title="WhatsApp">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">WhatsApp enquiries</h2>
          <p className="text-sm text-muted-foreground">
            Messages travellers send to your WhatsApp Business number arrive here automatically.
          </p>
        </div>

        {!connected && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">WhatsApp is not connected yet</CardTitle>
              <CardDescription>
                Connect your WhatsApp Business number, then mark it as connected on the{" "}
                <Link to="/settings/integrations" className="underline">
                  Integrations
                </Link>{" "}
                page so messages are filed to this agency.
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        {leads.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Messages received</CardDescription>
                  <CardTitle className="text-2xl">{rows.length}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Waiting for a reply</CardDescription>
                  <CardTitle className="text-2xl">{waiting}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Converted</CardDescription>
                  <CardTitle className="text-2xl">
                    {rows.filter((l) => l.status === "converted").length}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Conversations</CardTitle>
              </CardHeader>
              <CardContent>
                <LeadTable rows={rows} canManage={canManage} showSource={false} />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
