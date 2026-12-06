import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { createOrganization, membershipQuery } from "@/lib/org";
import { db } from "@/integrations/neon/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Create your agency — Travello-Manager" },
      {
        name: "description",
        content: "Name your travel agency and we'll set up roles, ledgers and books.",
      },
      { property: "og:title", content: "Create your agency — Travello-Manager" },
      {
        property: "og:description",
        content: "Set up your agency workspace with roles and a full chart of accounts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Onboarding,
});

function Onboarding() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: membership, isLoading } = useQuery(membershipQuery);
  const [name, setName] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    db.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata as
        { displayName?: string; full_name?: string } | undefined;
      const name = meta?.displayName ?? meta?.full_name;
      if (name) setFullName(name);
    });
  }, []);

  useEffect(() => {
    if (membership) navigate({ to: "/dashboard", replace: true });
  }, [membership, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await createOrganization(name.trim(), fullName.trim());
      await queryClient.invalidateQueries({ queryKey: membershipQuery.queryKey });
      toast.success("Workspace ready — roles and books have been set up.");
      navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create the workspace");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-12">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Create your agency</CardTitle>
          <CardDescription>
            We'll create your company, an owner role with full access, the eight standard staff
            roles and a complete chart of accounts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Agency name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Skyline Travels Ltd."
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fullName">Your name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy || isLoading}>
              Create agency
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
