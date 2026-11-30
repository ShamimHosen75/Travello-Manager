import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { PackageLifecycleDialog } from "@/components/package-lifecycle-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { money } from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";
import {
  PACKAGE_ACTION_LABELS,
  PACKAGE_STATUS_LABELS,
  PACKAGE_TXN_LABELS,
  allowedPackageActions,
  packageHistoryQuery,
  packagePermission,
  packageQuery,
  packageStatusVariant,
} from "@/lib/packages";
import type { PackageAction } from "@/lib/packages";

export const Route = createFileRoute("/_authenticated/packages/$packageId")({
  head: () => ({
    meta: [
      { title: "Package booking — Travello-Manager" },
      {
        name: "description",
        content: "Package booking details, costs, profit and the full history of every step.",
      },
      { property: "og:title", content: "Package booking — Travello-Manager" },
      {
        property: "og:description",
        content: "Booking detail with costs, profit and lifecycle history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PackageDetail,
});

function PackageDetail() {
  const { packageId } = Route.useParams();
  const [action, setAction] = useState<PackageAction | null>(null);
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const showProfit = can(membership, "report.view_profit");
  const pkg = useQuery(packageQuery(orgId, packageId));
  const history = useQuery(packageHistoryQuery(orgId, packageId));

  if (pkg.isLoading) {
    return (
      <AppShell title="Package booking">
        <Skeleton className="h-64 w-full" />
      </AppShell>
    );
  }
  const p = pkg.data;
  if (!p) {
    return (
      <AppShell title="Package booking">
        <Card>
          <CardHeader>
            <CardTitle>Booking not found</CardTitle>
            <CardDescription>It may belong to another agency.</CardDescription>
          </CardHeader>
        </Card>
      </AppShell>
    );
  }

  const actions = allowedPackageActions(p.status).filter((a) =>
    can(membership, packagePermission(a)),
  );

  return (
    <AppShell title={p.booking_no}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{p.title}</h2>
            <p className="text-sm text-muted-foreground">
              {p.booking_no} · {p.clients?.name} · {p.pax} traveller{p.pax === 1 ? "" : "s"}
              {p.destination ? ` · ${p.destination}` : ""}
            </p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Badge variant={packageStatusVariant(p.status)}>
              {PACKAGE_STATUS_LABELS[p.status]}
            </Badge>
            {actions.map((a) => (
              <Button key={a} variant="outline" onClick={() => setAction(a)}>
                {PACKAGE_ACTION_LABELS[a]}
              </Button>
            ))}
          </div>
        </div>

        {actions.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No further steps are possible for this booking.
          </p>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Booking details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm">
              <Row label="Booked on" value={p.booking_date} />
              <Row
                label="Travel"
                value={`${p.start_date ?? "—"}${p.end_date ? ` → ${p.end_date}` : ""}`}
              />
              <Row label="Package type" value={p.package_type ?? "—"} />
              <Row label="Lead traveller" value={p.passengers?.full_name ?? "—"} />
              <Row label="Supplier" value={p.suppliers?.name ?? "—"} />
              <Row label="Supplier bill" value={p.supplier_bill_id ? "Billed" : "Not billed yet"} />
              <Row label="Invoice" value={p.invoice_id ? "Invoiced" : "Not invoiced yet"} />
              <Row label="Remarks" value={p.remarks ?? "—"} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pricing</CardTitle>
              <CardDescription>Cost and profit are worked out by the server.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm">
              <Row label="Hotel cost" value={money(p.hotel_cost, currency)} />
              <Row label="Transport cost" value={money(p.transport_cost, currency)} />
              <Row label="Other cost" value={money(p.other_cost, currency)} />
              <Row label="Supplier fee" value={money(p.supplier_fee, currency)} />
              <Row label="Total supplier cost" value={money(p.supplier_cost, currency)} />
              <Row label="Service charge" value={money(p.service_charge, currency)} />
              <Row label="Discount" value={money(p.discount, currency)} />
              <Row label="Direct expense" value={money(p.direct_expense, currency)} />
              <Row label="Selling price" value={money(p.selling_price, currency)} />
              {showProfit && <Row label="Profit" value={money(p.profit, currency)} />}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>History</CardTitle>
            <CardDescription>Every step is kept; nothing is edited or removed.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {history.isLoading ? (
              <div className="p-4">
                <Skeleton className="h-24 w-full" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Step</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>To</TableHead>
                    <TableHead className="text-right">Penalty</TableHead>
                    <TableHead className="text-right">Charged</TableHead>
                    <TableHead className="text-right">Refundable</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(history.data ?? []).map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">
                        {PACKAGE_TXN_LABELS[t.txn_type]}
                      </TableCell>
                      <TableCell>{t.txn_date}</TableCell>
                      <TableCell>
                        {t.from_status ? PACKAGE_STATUS_LABELS[t.from_status] : "—"}
                      </TableCell>
                      <TableCell>{PACKAGE_STATUS_LABELS[t.to_status]}</TableCell>
                      <TableCell className="text-right">{money(t.penalty, currency)}</TableCell>
                      <TableCell className="text-right">
                        {money(t.customer_charge, currency)}
                      </TableCell>
                      <TableCell className="text-right">
                        {money(t.refundable_amount, currency)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{t.notes ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {orgId && action && (
        <PackageLifecycleDialog
          orgId={orgId}
          packageId={packageId}
          action={action}
          open
          onClose={() => setAction(null)}
        />
      )}
    </AppShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
