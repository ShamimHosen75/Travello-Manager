import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Plane, ShieldCheck, Stamp, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Travello-Manager — Travel Agency ERP" },
      {
        name: "description",
        content:
          "Run ticketing, visa processing, tour packages, invoicing and double-entry accounts for your travel agency in one secure platform.",
      },
      { property: "og:title", content: "Travello-Manager — Travel Agency ERP" },
      {
        property: "og:description",
        content: "Ticketing, visa, packages, invoicing and accounting for travel agencies.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: Plane,
    title: "Ticketing",
    body: "Issue, reissue, void, cancel and refund with the profit trail intact.",
  },
  {
    icon: Stamp,
    title: "Visa processing",
    body: "Checklists, passport custody and embassy fees tracked end to end.",
  },
  {
    icon: Users,
    title: "Clients & agents",
    body: "Corporate, retail, agent and sub-agent ledgers with credit limits.",
  },
  {
    icon: Wallet,
    title: "Invoicing & payments",
    body: "Allocate one payment across many invoices, safely under load.",
  },
  {
    icon: BookOpen,
    title: "Real accounting",
    body: "Double entry only — every balance derived from the ledger.",
  },
  {
    icon: ShieldCheck,
    title: "Enterprise security",
    body: "Role-based access enforced in the database, not just the UI.",
  },
];

function Landing() {
  return (
    <main className="min-h-screen bg-background">
      <header className="flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-2">
          <Plane className="h-5 w-5 text-primary" />
          <span className="font-semibold tracking-tight">Travello-Manager</span>
        </div>
        <Button asChild size="sm">
          <Link to="/auth">Sign in</Link>
        </Button>
      </header>

      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          The operating system for travel agencies
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
          Ticketing, visa processing, tour packages, invoicing, supplier payables and full
          double-entry accounting — one workspace per agency, built to scale to many.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/auth">Create your workspace</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Card key={f.title}>
              <CardHeader>
                <f.icon className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">{f.title}</CardTitle>
                <CardDescription>{f.body}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
