import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, UserPlus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { QuickTicketDialog } from "@/components/quick-ticket-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CLIENT_TYPE_LABELS,
  clientQuery,
  createPassenger,
  money,
  passengersQuery,
  ticketsQuery,
} from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/clients/$clientId")({
  head: () => ({
    meta: [
      { title: "Client profile — Travello-Manager" },
      { name: "description", content: "Client profile with passengers and recorded air tickets." },
      { property: "og:title", content: "Client profile — Travello-Manager" },
      { property: "og:description", content: "Passengers, passport records and ticket history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClientDetailPage,
});

const emptyPassenger = {
  fullName: "",
  title: "",
  gender: "",
  nationality: "",
  dob: "",
  passportNo: "",
  passportIssue: "",
  passportExpiry: "",
};

function NewPassengerDialog({ orgId, clientId }: { orgId: string; clientId: string }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyPassenger);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => createPassenger({ orgId, clientId, ...form, fullName: form.fullName.trim() }),
    onSuccess: () => {
      toast.success("Passenger added");
      setForm(emptyPassenger);
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["passengers"] });
    },
    onError: (error: Error) =>
      toast.error("Could not add the passenger", { description: error.message }),
  });

  const set = (key: keyof typeof emptyPassenger) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <UserPlus className="mr-1 h-4 w-4" /> Add passenger
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add passenger</DialogTitle>
          <DialogDescription>
            Passport expiry feeds the expiry reminders later on.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="p-name">
              Full name (as in passport) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="p-name"
              required
              value={form.fullName}
              onChange={(e) => set("fullName")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-title">Title</Label>
            <Input
              id="p-title"
              placeholder="Mr / Ms"
              value={form.title}
              onChange={(e) => set("title")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-gender">Gender</Label>
            <Input
              id="p-gender"
              value={form.gender}
              onChange={(e) => set("gender")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-nationality">Nationality</Label>
            <Input
              id="p-nationality"
              value={form.nationality}
              onChange={(e) => set("nationality")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-dob">Date of birth</Label>
            <Input
              id="p-dob"
              type="date"
              value={form.dob}
              onChange={(e) => set("dob")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-passport">Passport number</Label>
            <Input
              id="p-passport"
              value={form.passportNo}
              onChange={(e) => set("passportNo")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-issue">Passport issued</Label>
            <Input
              id="p-issue"
              type="date"
              value={form.passportIssue}
              onChange={(e) => set("passportIssue")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-expiry">Passport expiry</Label>
            <Input
              id="p-expiry"
              type="date"
              value={form.passportExpiry}
              onChange={(e) => set("passportExpiry")(e.target.value)}
            />
          </div>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save passenger"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ClientDetailPage() {
  const { clientId } = Route.useParams();
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";

  const client = useQuery(clientQuery(orgId, clientId));
  const passengers = useQuery(passengersQuery(orgId, clientId));
  const tickets = useQuery(ticketsQuery(orgId, clientId));

  if (client.isLoading) {
    return (
      <AppShell title="Client">
        <Skeleton className="h-64 w-full" />
      </AppShell>
    );
  }

  if (!client.data) {
    return (
      <AppShell title="Client">
        <Card>
          <CardHeader>
            <CardTitle>Client not found</CardTitle>
            <CardDescription>
              This client does not exist, or it belongs to another agency.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/clients">
                <ArrowLeft className="mr-1 h-4 w-4" /> Back to clients
              </Link>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const c = client.data;

  return (
    <AppShell title={c.name}>
      <div className="grid gap-6">
        <Card>
          <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                {c.name}
                <Badge variant="secondary">{CLIENT_TYPE_LABELS[c.type]}</Badge>
                <Badge variant={c.status === "active" ? "secondary" : "outline"}>{c.status}</Badge>
              </CardTitle>
              <CardDescription className="font-mono">{c.client_code}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="ghost">
                <Link to="/clients">
                  <ArrowLeft className="mr-1 h-4 w-4" /> All clients
                </Link>
              </Button>
              {orgId && can(membership, "ticket.create") && (
                <QuickTicketDialog
                  orgId={orgId}
                  clientId={c.id}
                  clientName={c.name}
                  currency={currency}
                  variant="default"
                />
              )}
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-muted-foreground">Phone</p>
              <p>{c.phone ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="break-all">{c.email ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Country</p>
              <p>{c.country ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Credit limit</p>
              <p className="font-mono">{money(c.credit_limit, currency)}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Passengers</CardTitle>
              <CardDescription>Travellers booked under this client.</CardDescription>
            </div>
            {orgId && can(membership, "client.create") && (
              <NewPassengerDialog orgId={orgId} clientId={c.id} />
            )}
          </CardHeader>
          <CardContent>
            {passengers.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (passengers.data ?? []).length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No passengers yet. Add one so you can attach it to tickets and visa files.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead className="hidden sm:table-cell">Passport</TableHead>
                      <TableHead className="hidden md:table-cell">Nationality</TableHead>
                      <TableHead>Expiry</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {passengers.data!.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">
                          {p.title ? `${p.title} ` : ""}
                          {p.full_name}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell font-mono text-xs">
                          {p.passport_no ?? "—"}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm">
                          {p.nationality ?? "—"}
                        </TableCell>
                        <TableCell className="text-sm">{p.passport_expiry ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tickets</CardTitle>
            <CardDescription>Recorded air tickets for this client.</CardDescription>
          </CardHeader>
          <CardContent>
            {tickets.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (tickets.data ?? []).length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No tickets recorded yet for this client.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ticket</TableHead>
                      <TableHead className="hidden sm:table-cell">Route</TableHead>
                      <TableHead className="hidden md:table-cell">Travel</TableHead>
                      <TableHead className="text-right">Selling</TableHead>
                      {can(membership, "report.view_profit") && (
                        <TableHead className="text-right">Profit</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tickets.data!.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell>
                          <span className="font-mono text-xs">{t.ticket_no}</span>
                          {t.airline_name && (
                            <span className="block text-xs text-muted-foreground">
                              {t.airline_name}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-sm">
                          {t.origin && t.destination ? `${t.origin} → ${t.destination}` : "—"}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm">
                          {t.departure_date ?? "—"}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {money(t.selling_price, t.currency)}
                        </TableCell>
                        {can(membership, "report.view_profit") && (
                          <TableCell className="text-right font-mono text-xs">
                            {money(t.profit, t.currency)}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
