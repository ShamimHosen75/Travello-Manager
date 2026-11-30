import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Search, UserPlus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  CLIENT_TYPE_LABELS,
  clientsQuery,
  createClient,
  money,
  type ClientRow,
} from "@/lib/clients";
import { can, membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/clients/")({
  head: () => ({
    meta: [
      { title: "Clients — Travello-Manager" },
      {
        name: "description",
        content: "Manage travel agency clients: individuals, corporates, agents and sub-agents.",
      },
      { property: "og:title", content: "Clients — Travello-Manager" },
      {
        property: "og:description",
        content: "Client directory with passengers, credit limits and quick ticket creation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClientsPage,
});

const emptyClient = {
  name: "",
  type: "individual" as ClientRow["type"],
  company: "",
  phone: "",
  email: "",
  country: "",
  address: "",
  openingBalance: "",
  creditLimit: "",
  notes: "",
};

function NewClientDialog({ orgId }: { orgId: string }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyClient);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      createClient({
        orgId,
        name: form.name.trim(),
        type: form.type,
        company: form.company,
        phone: form.phone,
        email: form.email,
        country: form.country,
        address: form.address,
        openingBalance: form.openingBalance ? Number(form.openingBalance) : 0,
        creditLimit: form.creditLimit ? Number(form.creditLimit) : 0,
        notes: form.notes,
      }),
    onSuccess: () => {
      toast.success("Client added");
      setForm(emptyClient);
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
    onError: (error: Error) =>
      toast.error("Could not add the client", { description: error.message }),
  });

  const set = (key: keyof typeof emptyClient) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="mr-1 h-4 w-4" /> New client
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New client</DialogTitle>
          <DialogDescription>
            A client code is generated automatically. Any opening balance is posted to the books.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="c-name">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="c-name"
              required
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="c-type">Type</Label>
            <Select value={form.type} onValueChange={(v) => set("type")(v)}>
              <SelectTrigger id="c-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CLIENT_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="c-company">Company</Label>
            <Input
              id="c-company"
              value={form.company}
              onChange={(e) => set("company")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="c-phone">Phone</Label>
            <Input id="c-phone" value={form.phone} onChange={(e) => set("phone")(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="c-email">Email</Label>
            <Input
              id="c-email"
              type="email"
              value={form.email}
              onChange={(e) => set("email")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="c-country">Country</Label>
            <Input
              id="c-country"
              value={form.country}
              onChange={(e) => set("country")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="c-open">Opening balance due</Label>
            <Input
              id="c-open"
              type="number"
              min="0"
              step="0.01"
              value={form.openingBalance}
              onChange={(e) => set("openingBalance")(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="c-credit">Credit limit</Label>
            <Input
              id="c-credit"
              type="number"
              min="0"
              step="0.01"
              value={form.creditLimit}
              onChange={(e) => set("creditLimit")(e.target.value)}
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="c-address">Address</Label>
            <Input
              id="c-address"
              value={form.address}
              onChange={(e) => set("address")(e.target.value)}
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="c-notes">Notes</Label>
            <Textarea
              id="c-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => set("notes")(e.target.value)}
            />
          </div>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save client"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ClientsPage() {
  const { data: membership, isLoading: loadingMembership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const currency = membership?.organization.base_currency ?? "BDT";
  const [search, setSearch] = useState("");

  const clients = useQuery(clientsQuery(orgId, search));

  return (
    <AppShell title="Clients">
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Client directory</CardTitle>
            <CardDescription>
              Individuals, corporates, agents and sub-agents belonging to your agency.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search clients"
                placeholder="Search name, code, phone…"
                className="pl-8 sm:w-64"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {orgId && can(membership, "client.create") && <NewClientDialog orgId={orgId} />}
          </div>
        </CardHeader>
        <CardContent>
          {loadingMembership || clients.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : clients.error ? (
            <p className="text-sm text-destructive">
              We could not load your clients. Please refresh and try again.
            </p>
          ) : (clients.data ?? []).length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium">
                {search ? "No clients match that search." : "No clients yet."}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {search
                  ? "Try a different name, code or phone number."
                  : "Add your first client to start recording tickets and invoices."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden md:table-cell">Type</TableHead>
                    <TableHead className="hidden md:table-cell">Contact</TableHead>
                    <TableHead className="text-right">Credit limit</TableHead>
                    <TableHead className="w-20">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clients.data!.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono text-xs">{c.client_code}</TableCell>
                      <TableCell>
                        <Link
                          to="/clients/$clientId"
                          params={{ clientId: c.id }}
                          className="font-medium underline-offset-4 hover:underline"
                        >
                          {c.name}
                        </Link>
                        {c.company && (
                          <span className="block text-xs text-muted-foreground">{c.company}</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {CLIENT_TYPE_LABELS[c.type]}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {c.phone ?? c.email ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {money(c.credit_limit, currency)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={c.status === "active" ? "secondary" : "outline"}>
                          {c.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
