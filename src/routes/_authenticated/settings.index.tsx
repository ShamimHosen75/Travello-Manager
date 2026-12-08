import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { SettingsLayout } from "@/components/settings/settings-layout";
import { StatusBadge } from "@/components/data-table/status-badge";
import { SETTINGS_NAV, navGroupItems } from "@/components/nav-config";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { INTEGRATION_CATALOGUE, integrationsQuery } from "@/lib/admin";
import { aiAssistantQuery } from "@/lib/ai-assistant";
import { membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import { GATEWAYS, gatewaySettingsQuery } from "@/lib/payment-gateways";
import type { NavPath } from "@/components/nav-config";

export const Route = createFileRoute("/_authenticated/settings/")({
  head: () =>
    pageHead("Settings", "Connections, appearance, security and notifications for your agency."),
  component: SettingsOverview,
});

type Tile = {
  key: string;
  name: string;
  connected: boolean;
  mode?: string | undefined;
  to: NavPath;
};

const MARKETING_LINKS = navGroupItems("marketing");

function SettingsOverview() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const integrations = useQuery(integrationsQuery(orgId));
  const gateways = useQuery(gatewaySettingsQuery(orgId));
  const ai = useQuery(aiAssistantQuery(orgId));

  const tiles: Tile[] = [
    ...INTEGRATION_CATALOGUE.map((def) => ({
      key: def.provider,
      name: def.name,
      connected: !!integrations.data?.find((r) => r.provider === def.provider)?.is_connected,
      to: "/settings/integrations" as NavPath,
    })),
    ...GATEWAYS.map((g) => ({
      key: g.id,
      name: g.name,
      connected: !!gateways.data?.[g.id].enabled,
      mode: gateways.data?.[g.id].mode,
      to: "/settings/payments" as NavPath,
    })),
    {
      key: "ai",
      name: "AI assistant",
      connected: false,
      mode: ai.data?.mode,
      to: "/settings/ai" as NavPath,
    },
  ];
  const connected = tiles.filter((t) => t.connected).length;
  const live = tiles.filter((t) => t.connected && t.mode === "live").length;

  async function checkAll() {
    const result = await integrations.refetch();
    if (result.error) {
      toast.error("Could not read the connections", { description: result.error.message });
      return;
    }
    toast.success("Connections checked", {
      description: `${result.data?.filter((r) => r.is_connected).length ?? 0} of ${INTEGRATION_CATALOGUE.length} workspace integrations are marked connected.`,
    });
  }

  return (
    <SettingsLayout
      title="Settings"
      description="Everything your agency is connected to, how the dashboard looks, and how your team is alerted. Each service switches on as soon as its keys are saved."
    >
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <CardTitle className="text-base">Connections</CardTitle>
            <CardDescription>
              {connected} of {tiles.length} connected · {live} live
            </CardDescription>
          </div>
          <Button asChild variant="link" className="h-auto p-0">
            <Link to="/settings/integrations">All integrations</Link>
          </Button>
        </CardHeader>
        <Separator />
        <CardContent className="space-y-4 pt-4">
          {integrations.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {tiles.map((t) => (
                <Link
                  key={t.key}
                  to={t.to}
                  className="flex min-h-12 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent"
                >
                  <span className="truncate">{t.name}</span>
                  <span className="flex shrink-0 gap-1">
                    {t.connected && t.mode === "test" && <StatusBadge status="test" label="Test" />}
                    <StatusBadge
                      status={t.connected ? "connected" : "inactive"}
                      label={t.connected ? "Connected" : "Not connected"}
                    />
                  </span>
                </Link>
              ))}
            </div>
          )}
          <Separator />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button variant="outline" onClick={checkAll} disabled={integrations.isFetching}>
              <RefreshCw className={integrations.isFetching ? "animate-spin" : ""} />
              Check all connections
            </Button>
            <p className="text-xs text-muted-foreground">
              Reads the saved state of every integration. Nothing is sent to clients. Each
              connection starts in test mode; switch it to Live on its page once its check passes.
            </p>
          </div>
        </CardContent>
      </Card>

      {SETTINGS_NAV.map((section) => (
        <SectionCards
          key={section.label}
          label={section.label}
          items={section.items.filter((i) => i.to !== "/settings")}
        />
      ))}
      <SectionCards
        label="Marketing"
        items={MARKETING_LINKS.map((i) => ({ ...i, description: MARKETING_HINTS[i.to] ?? "" }))}
      />
    </SettingsLayout>
  );
}

const MARKETING_HINTS: Record<string, string> = {
  "/marketing": "Leads, channels and enquiries from social media at a glance.",
  "/marketing/campaigns": "Bookings and sales each campaign brought in.",
  "/marketing/meta-ads": "Spend and results from Facebook and Instagram ads.",
  "/marketing/meta-leads": "People who filled in a lead form. Call them, then mark how it went.",
  "/marketing/whatsapp": "Enquiries that arrived on your WhatsApp Business number.",
  "/marketing/automations": "Messages that go out by themselves when a booking moves along.",
};

function SectionCards({
  label,
  items,
}: {
  label: string;
  items: { label: string; to: NavPath; description: string }[];
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="group rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{item.label}</span>
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
