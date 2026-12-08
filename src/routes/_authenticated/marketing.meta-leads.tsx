import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { LeadTable } from "@/components/lead-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { can, membershipQuery } from "@/lib/org";
import { groupLeads, leadsListQuery } from "@/lib/leads";
import { integrationsQuery } from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/marketing/meta-leads")({
  head: () => ({
    meta: [
      { title: "Meta Leads — Travello-Manager" },
      {
        name: "description",
        content: "Enquiries from your Facebook and Instagram lead forms.",
      },
      { property: "og:title", content: "Meta Leads — Travello-Manager" },
      {
        property: "og:description",
        content: "Facebook and Instagram lead form enquiries collected into your workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MetaLeadsPage,
});

function MetaLeadsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "client.update");
  const leads = useQuery(leadsListQuery(orgId, { source: "meta_leads" }));
  const integrations = useQuery(integrationsQuery(orgId));

  const connected = !!integrations.data?.find((r) => r.provider === "meta_leads")?.is_connected;
  const rows = leads.data ?? [];
  const forms = groupLeads(rows, "campaign_name");

  return (
    <AppShell title="Meta Leads">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">Facebook &amp; Instagram lead forms</h2>
          <p className="text-sm text-muted-foreground">
            Every enquiry someone submits through your lead forms lands here.
          </p>
        </div>

        {!connected && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lead forms are not connected yet</CardTitle>
              <CardDescription>
                Mark Meta Leads as connected on the{" "}
                <Link to="/settings/integrations" className="underline">
                  Integrations
                </Link>{" "}
                page and point your Facebook page's lead notifications at this workspace.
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
                  <CardDescription>Form enquiries</CardDescription>
                  <CardTitle className="text-2xl">{rows.length}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Not contacted</CardDescription>
                  <CardTitle className="text-2xl">
                    {rows.filter((l) => l.status === "new").length}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Campaigns involved</CardDescription>
                  <CardTitle className="text-2xl">{forms.length}</CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Enquiries</CardTitle>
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
