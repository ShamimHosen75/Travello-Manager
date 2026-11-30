import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { LeadTable } from "@/components/lead-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { can, membershipQuery } from "@/lib/org";
import { LEAD_SOURCE_LABELS, leadsBySource, leadsListQuery, type LeadSource } from "@/lib/leads";

export const Route = createFileRoute("/_authenticated/marketing/")({
  head: () => ({
    meta: [
      { title: "Social Overview — Travello-Manager" },
      {
        name: "description",
        content: "Enquiries arriving from WhatsApp, Facebook and Instagram in one place.",
      },
      { property: "og:title", content: "Social Overview — Travello-Manager" },
      {
        property: "og:description",
        content: "See where your travel enquiries come from and how many are still waiting.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SocialOverviewPage,
});

const SOURCE_LINKS: Partial<
  Record<LeadSource, "/marketing/whatsapp" | "/marketing/meta-leads" | "/marketing/meta-ads">
> = {
  whatsapp: "/marketing/whatsapp",
  meta_leads: "/marketing/meta-leads",
  meta_ads: "/marketing/meta-ads",
};

function SocialOverviewPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "client.manage");
  const leads = useQuery(leadsListQuery(orgId));

  const rows = leads.data ?? [];
  const bySource = leadsBySource(rows);
  const newCount = rows.filter((l) => l.status === "new").length;
  const converted = rows.filter((l) => l.status === "converted").length;

  return (
    <AppShell title="Social Overview">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">Social overview</h2>
          <p className="text-sm text-muted-foreground">
            Every enquiry your agency receives from messaging and social accounts, newest first.
          </p>
        </div>

        {leads.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Total enquiries</CardDescription>
                  <CardTitle className="text-2xl">{rows.length}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Most recent 300</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Still waiting</CardDescription>
                  <CardTitle className="text-2xl">{newCount}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Nobody has replied yet</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Turned into business</CardDescription>
                  <CardTitle className="text-2xl">{converted}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Marked as converted</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Where they came from</CardDescription>
                  <CardTitle className="text-2xl">
                    {(Object.keys(bySource) as LeadSource[]).filter((s) => bySource[s] > 0).length}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-0.5">
                  {(Object.keys(bySource) as LeadSource[]).map((s) => {
                    const to = SOURCE_LINKS[s];
                    const line = `${LEAD_SOURCE_LABELS[s]}: ${bySource[s]}`;
                    return (
                      <p key={s} className="text-xs text-muted-foreground">
                        {to ? (
                          <Link to={to} className="hover:underline">
                            {line}
                          </Link>
                        ) : (
                          line
                        )}
                      </p>
                    );
                  })}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">All enquiries</CardTitle>
                <CardDescription>Change a status as your team follows each one up.</CardDescription>
              </CardHeader>
              <CardContent>
                <LeadTable rows={rows} canManage={canManage} />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
