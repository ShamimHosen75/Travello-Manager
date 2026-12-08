import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS, leadsQuery } from "@/lib/leads";

export function MarketingLeadsPanel({ orgId }: { orgId: string }) {
  const leads = useQuery(leadsQuery(orgId));

  if (leads.isLoading) return <Skeleton className="h-56 w-full" />;
  if (leads.error) return null;

  const rows = leads.data ?? [];
  const newCount = rows.filter((l) => l.status === "new").length;
  const today = rows.filter(
    (l) => new Date(l.received_at).toDateString() === new Date().toDateString(),
  ).length;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="rounded-2xl">
        <CardHeader className="pb-2">
          <CardDescription>New leads waiting</CardDescription>
          <CardTitle className="text-2xl">{newCount}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <p className="text-xs text-muted-foreground">{today} arrived today</p>
          <p className="text-xs text-muted-foreground">
            From WhatsApp and Meta ads ·{" "}
            <Link to="/settings/integrations" className="underline">
              Integrations
            </Link>
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-2xl lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Latest enquiries</CardTitle>
          <CardDescription>
            Newest first, as they arrive from your connected accounts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No enquiries yet. Once WhatsApp or Meta lead forms are connected, new enquiries appear
              here automatically.
            </p>
          ) : (
            <ul className="divide-y">
              {rows.slice(0, 6).map((lead) => (
                <li key={lead.id} className="flex items-start justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {lead.full_name ?? lead.phone ?? lead.email ?? "Unnamed enquiry"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {lead.message ?? lead.campaign_name ?? lead.form_name ?? "—"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="outline">{LEAD_SOURCE_LABELS[lead.source]}</Badge>
                    <Badge variant={lead.status === "new" ? "default" : "secondary"}>
                      {LEAD_STATUS_LABELS[lead.status]}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
