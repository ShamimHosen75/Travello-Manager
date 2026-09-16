import { createFileRoute } from "@tanstack/react-router";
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

export const Route = createFileRoute("/_authenticated/marketing/campaigns")({
  head: () => ({
    meta: [
      { title: "Campaigns — Travello-Manager" },
      { name: "description", content: "How each marketing campaign performs for your agency." },
      { property: "og:title", content: "Campaigns — Travello-Manager" },
      {
        property: "og:description",
        content: "Enquiries, follow-ups and conversions grouped by marketing campaign.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CampaignsPage,
});

function CampaignsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const leads = useQuery(leadsListQuery(orgId));

  const rows = leads.data ?? [];
  const campaigns = groupLeads(rows, "campaign_name");

  return (
    <AppShell title="Campaigns">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">Campaigns</h2>
          <p className="text-sm text-muted-foreground">
            Each campaign with the enquiries it brought in and how many turned into business.
          </p>
        </div>

        {leads.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Campaigns with activity</CardDescription>
                  <CardTitle className="text-2xl">{campaigns.length}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Enquiries in total</CardDescription>
                  <CardTitle className="text-2xl">{rows.length}</CardTitle>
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
                <CardTitle className="text-base">Campaign results</CardTitle>
              </CardHeader>
              <CardContent>
                {campaigns.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No campaign activity yet. Enquiries carrying a campaign name are grouped here.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Campaign</TableHead>
                        <TableHead className="text-right">Enquiries</TableHead>
                        <TableHead className="text-right">Waiting</TableHead>
                        <TableHead className="text-right">Converted</TableHead>
                        <TableHead>Latest</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {campaigns.map((c) => (
                        <TableRow key={c.name}>
                          <TableCell className="font-medium">{c.name}</TableCell>
                          <TableCell className="text-right">{c.total}</TableCell>
                          <TableCell className="text-right">{c.newCount}</TableCell>
                          <TableCell className="text-right">{c.converted}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(c.lastAt).toLocaleString()}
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
