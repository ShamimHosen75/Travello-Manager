import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CalendarPlus, Check, Printer, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/data-table/status-badge";
import { PageHeader } from "@/components/page-header";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { money } from "@/lib/clients";
import { membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import {
  QUOTE_SERVICE_LABELS,
  QUOTE_STATUS_LABELS,
  deleteQuotation,
  effectiveStatus,
  quotationQuery,
  quoteTotal,
  updateQuotation,
  type QuoteStatus,
} from "@/lib/quotations";
import { localDateISO } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/quotations/$quotationId")({
  head: () => pageHead("Quotation", "A priced offer for a client."),
  component: QuotationPage,
});

function QuotationPage() {
  const { quotationId } = Route.useParams();
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const quotation = useQuery(quotationQuery(orgId, quotationId));
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const q = quotation.data;

  const setStatus = useMutation({
    mutationFn: (status: QuoteStatus) => updateQuotation(orgId!, quotationId, { status }),
    onSuccess: (_, status) => {
      void queryClient.invalidateQueries({ queryKey: ["quotations"] });
      toast.success(`Marked as ${QUOTE_STATUS_LABELS[status].toLowerCase()}`);
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteQuotation(orgId!, quotationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["quotations"] });
      toast.success("Quotation deleted");
      void navigate({ to: "/quotations" });
    },
  });

  if (quotation.isLoading)
    return (
      <AppShell title="Quotation">
        <Skeleton className="h-96 w-full" />
      </AppShell>
    );
  if (!q)
    return (
      <AppShell title="Quotation">
        <p className="text-sm text-muted-foreground">
          This quotation was not found.{" "}
          <Link to="/quotations" className="text-primary underline">
            Back to quotations
          </Link>
        </p>
      </AppShell>
    );

  const status = effectiveStatus(q, localDateISO());
  const totals = quoteTotal(q);

  return (
    <AppShell title={q.quote_no}>
      <div className="space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/quotations">
            <ArrowLeft />
            Quotations
          </Link>
        </Button>
        <PageHeader
          title={`${q.quote_no} · ${q.title}`}
          description={`${q.client_name} · ${QUOTE_SERVICE_LABELS[q.service]}${q.destination ? ` · ${q.destination}` : ""}`}
          meta={
            <>
              <StatusBadge status={status} label={QUOTE_STATUS_LABELS[status]} />
              <SampleDataBadge />
            </>
          }
          actions={
            <>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer />
                Print
              </Button>
              {(status === "draft" || status === "expired") && (
                <Button onClick={() => setStatus.mutate("sent")}>
                  <Send />
                  Mark as sent
                </Button>
              )}
              {status === "sent" && (
                <>
                  <Button variant="outline" onClick={() => setStatus.mutate("declined")}>
                    <X />
                    Declined
                  </Button>
                  <Button onClick={() => setStatus.mutate("accepted")}>
                    <Check />
                    Accepted
                  </Button>
                </>
              )}
              {status === "accepted" && (
                <Button asChild>
                  <Link to="/bookings">
                    <CalendarPlus />
                    Create the booking
                  </Link>
                </Button>
              )}
            </>
          }
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Price</CardTitle>
            </CardHeader>
            <CardContent className="responsive-table overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit price</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {q.items.map((it, i) => (
                    <TableRow key={i}>
                      <TableCell>{it.description}</TableCell>
                      <TableCell className="text-right tabular-nums">{it.qty}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {money(it.unit_price, currency)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {money(it.qty * it.unit_price, currency)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  {q.discount > 0 && (
                    <TableRow>
                      <TableCell colSpan={3}>Discount</TableCell>
                      <TableCell className="text-right tabular-nums">
                        −{money(q.discount, currency)}
                      </TableCell>
                    </TableRow>
                  )}
                  <TableRow>
                    <TableCell colSpan={3} className="font-semibold">
                      Total
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {money(totals.total, currency)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
              {q.notes && <p className="mt-4 text-sm text-muted-foreground">{q.notes}</p>}
            </CardContent>
          </Card>

          <Card className="self-start">
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Detail label="Client" value={q.client_name} />
              <Detail label="Travellers" value={String(q.pax)} />
              <Detail label="Travel date" value={q.travel_date ?? "Not set"} />
              <Detail label="Valid until" value={q.valid_until} />
              <Detail label="Created" value={new Date(q.created_at).toLocaleDateString()} />
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 w-full text-destructive hover:text-destructive"
                onClick={() => remove.mutate()}
              >
                <Trash2 />
                Delete quotation
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b pb-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
