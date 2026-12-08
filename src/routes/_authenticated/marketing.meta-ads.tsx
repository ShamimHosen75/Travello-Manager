import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { membershipQuery } from "@/lib/org";
import { groupLeads, leadsListQuery } from "@/lib/leads";
import { integrationsQuery } from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/marketing/meta-ads")({
  head: () => ({
    meta: [
      { title: "Meta Ads — Travello-Manager" },
      {
        name: "description",
        content: "Results your Facebook and Instagram ads bring into the agency.",
      },
      { property: "og:title", content: "Meta Ads — Travello-Manager" },
      {
        property: "og:description",
        content: "See which Facebook and Instagram ads are producing travel enquiries.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MetaAdsPage,
});

function MetaAdsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const leads = useQuery(leadsListQuery(orgId));
  const integrations = useQuery(integrationsQuery(orgId));

  const connected = !!integrations.data?.find((r) => r.provider === "meta_ads")?.is_connected;
  const rows = (leads.data ?? []).filter(
    (l) => l.source === "meta_ads" || l.source === "meta_leads",
  );
  const ads = groupLeads(rows, "ad_name");

  return (
    <AppShell title="Meta Ads">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">Meta Ads results</h2>
          <p className="text-sm text-muted-foreground">
            Which Facebook and Instagram ads are actually bringing enquiries to your agency.
          </p>
        </div>

        {!connected && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Meta Ads is not connected yet</CardTitle>
              <CardDescription>
                Once connected on the{" "}
                <Link to="/settings/integrations" className="underline">
                  Integrations
                </Link>{" "}
                page, the enquiries each ad produces are counted here. Ad spend and reach need the
                Meta advertising account itself; enquiry results work as soon as leads arrive.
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
                  <CardDescription>Enquiries from ads</CardDescription>
                  <CardTitle className="text-2xl">{rows.length}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Ads producing enquiries</CardDescription>
                  <CardTitle className="text-2xl">{ads.length}</CardTitle>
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
                <CardTitle className="text-base">By ad</CardTitle>
                <CardDescription>
                  Counted from the enquiries each ad delivered, newest activity first.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {ads.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No ad enquiries yet. They appear as soon as your ads start producing leads.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ad</TableHead>
                        <TableHead className="text-right">Enquiries</TableHead>
                        <TableHead className="text-right">Waiting</TableHead>
                        <TableHead className="text-right">Converted</TableHead>
                        <TableHead>Latest</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ads.map((ad) => (
                        <TableRow key={ad.name}>
                          <TableCell className="font-medium">{ad.name}</TableCell>
                          <TableCell className="text-right">{ad.total}</TableCell>
                          <TableCell className="text-right">{ad.newCount}</TableCell>
                          <TableCell className="text-right">{ad.converted}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(ad.lastAt).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
