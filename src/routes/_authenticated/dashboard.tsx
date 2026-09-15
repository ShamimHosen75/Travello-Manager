import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Travello-Manager" },
      { name: "description", content: "Your agency at a glance: sales, dues, payables and cash position." },
      { property: "og:title", content: "Dashboard — Travello-Manager" },
      { property: "og:description", content: "Sales, receivables, payables and cash for your travel agency." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const tiles = [
  { title: "Sales this month", value: "—", hint: "Arrives with ticketing (Wave 3)" },
  { title: "Client dues", value: "—", hint: "Arrives with invoicing (Wave 4)" },
  { title: "Supplier payable", value: "—", hint: "Arrives with supplier bills (Wave 4)" },
  { title: "Cash & bank", value: "—", hint: "Arrives with payments (Wave 4)" },
];

function Dashboard() {
  const navigate = useNavigate();
  const { data: membership, isLoading } = useQuery(membershipQuery);

  useEffect(() => {
    if (!isLoading && !membership) navigate({ to: "/onboarding", replace: true });
  }, [isLoading, membership, navigate]);

  return (
    <AppShell title="Dashboard">
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map((t) => (
            <Skeleton key={t.title} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              Welcome to {membership?.organization.name}
            </h2>
            <p className="text-sm text-muted-foreground">
              Signed in as {membership?.role.name} with {membership?.permissions.length ?? 0} permissions.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tiles.map((tile) => (
              <Card key={tile.title}>
                <CardHeader className="pb-2">
                  <CardDescription>{tile.title}</CardDescription>
                  <CardTitle className="text-2xl">{tile.value}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{tile.hint}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
