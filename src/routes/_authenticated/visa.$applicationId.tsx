import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { VisaLifecycleDialog } from "@/components/visa-lifecycle-dialog";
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
  VISA_ACTION_LABELS,
  VISA_STATUS_LABELS,
  VISA_TXN_LABELS,
  allowedVisaActions,
  visaHistoryQuery,
  visaPermission,
  visaQuery,
  visaStatusVariant,
  type VisaAction,
} from "@/lib/visa";

export const Route = createFileRoute("/_authenticated/visa/$applicationId")({
  head: () => ({
    meta: [
      { title: "Visa application — Travello-Manager" },
      {
        name: "description",
        content:
          "Visa application details, fees and the full history of every step taken on the file.",
      },
      { property: "og:title", content: "Visa application — Travello-Manager" },
      {
        property: "og:description",
        content: "Applicant, embassy, fees and the unchangeable history of a visa application.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VisaDetailPage,
});

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value ?? "—"}</dd>
    </div>
  );
}

function VisaDetailPage() {
  const { applicationId } = Route.useParams();
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const showProfit = can(membership, "report.view_profit");

  const application = useQuery(visaQuery(orgId, applicationId));
  const history = useQuery(visaHistoryQuery(orgId, applicationId));
  const [action, setAction] = useState<VisaAction | null>(null);

  const v = application.data;
  const actions = v
    ? allowedVisaActions(v.status).filter((a) => can(membership, visaPermission(a)))
    : [];

  return (
    <AppShell title={v ? `Visa ${v.application_no}` : "Visa application"}>
      {loadingMembership || application.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !v ? (
        <Card>
          <CardHeader>
            <CardTitle>Application not found</CardTitle>
            <CardDescription>
              It may belong to another agency, or the link is out of date.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/visa">Back to visa applications</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader className="gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <span className="font-mono text-base">{v.application_no}</span>
                  <Badge variant={visaStatusVariant(v.status)}>
                    {VISA_STATUS_LABELS[v.status]}
                  </Badge>
                </CardTitle>
                <CardDescription>
                  {v.country}
                  {v.visa_type ? ` · ${v.visa_type}` : ""} for{" "}
                  <Link
                    to="/clients/$clientId"
                    params={{ clientId: v.client_id }}
                    className="underline-offset-4 hover:underline"
                  >
                    {v.clients?.name}
                  </Link>
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                {actions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No further steps are possible on this application.
                  </p>
                ) : (
                  actions.map((a) => (
                    <Button
                      key={a}
                      size="sm"
                      variant={a === "cancel" || a === "reject" ? "outline" : "default"}
                      onClick={() => setAction(a)}
                    >
                      {VISA_ACTION_LABELS[a]}
                    </Button>
                  ))
                )}
              </div>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
                <Field label="Applicant" value={v.passengers?.full_name} />
                <Field label="Passport" value={v.passengers?.passport_no} />
                <Field label="Entry" value={v.entry_type} />
                <Field label="Embassy / centre" value={v.embassy} />
                <Field label="Supplier" value={v.suppliers?.name} />
                <Field label="Supplier reference" value={v.supplier_ref} />
                <Field label="Applied" value={v.applied_date} />
                <Field label="Submitted" value={v.submitted_date} />
                <Field label="Expected decision" value={v.expected_date} />
                <Field label="Decision date" value={v.decision_date} />
                <Field label="Visa number" value={v.visa_number} />
                <Field label="Visa validity" value={v.visa_expiry_date} />
              </dl>
              {v.remarks && <p className="mt-4 text-sm text-muted-foreground">{v.remarks}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pricing</CardTitle>
              <CardDescription>
                Cost and profit are calculated and stored by the server, never by the browser.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
                <Field label="Embassy fee" value={money(v.embassy_fee, v.currency || currency)} />
                <Field label="Supplier fee" value={money(v.supplier_fee, v.currency || currency)} />
                <Field label="Total cost" value={money(v.supplier_cost, v.currency || currency)} />
                <Field
                  label="Service charge"
                  value={money(v.service_charge, v.currency || currency)}
                />
                <Field label="Discount" value={money(v.discount, v.currency || currency)} />
                <Field
                  label="Direct expense"
                  value={money(v.direct_expense, v.currency || currency)}
                />
                <Field
                  label="Selling price"
                  value={money(v.selling_price, v.currency || currency)}
                />
                {showProfit && (
                  <Field label="Profit" value={money(v.profit, v.currency || currency)} />
                )}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
              <CardDescription>
                Every step is kept forever. Nothing here can be edited or removed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {history.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : (history.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No steps recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Step</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="hidden md:table-cell">Change</TableHead>
                        <TableHead className="text-right">Charged to client</TableHead>
                        <TableHead className="text-right">Cost change</TableHead>
                        {showProfit && <TableHead className="text-right">Profit change</TableHead>}
                        <TableHead className="hidden lg:table-cell">Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.data!.map((t) => (
                        <TableRow key={t.id}>
                          <TableCell className="text-sm">{VISA_TXN_LABELS[t.txn_type]}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {t.txn_date}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                            {t.from_status ? `${VISA_STATUS_LABELS[t.from_status]} → ` : ""}
                            {VISA_STATUS_LABELS[t.to_status]}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(t.customer_charge, v.currency || currency)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {money(t.supplier_cost_delta, v.currency || currency)}
                          </TableCell>
                          {showProfit && (
                            <TableCell className="text-right font-mono text-xs">
                              {money(t.profit_delta, v.currency || currency)}
                            </TableCell>
                          )}
                          <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                            {t.notes ?? "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {orgId && (
            <VisaLifecycleDialog
              orgId={orgId}
              applicationId={v.id}
              applicationNo={v.application_no}
              action={action}
              onClose={() => setAction(null)}
            />
          )}
        </div>
      )}
    </AppShell>
  );
}
