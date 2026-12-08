import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SettingsLayout } from "@/components/settings/settings-layout";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { StatusBadge } from "@/components/data-table/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import {
  branchesQuery,
  orgProfileQuery,
  saveSocialLinks,
  socialLinksQuery,
  updateOrgProfile,
  type OrgProfileInput,
  type SocialLinks,
} from "@/lib/settings";

export const Route = createFileRoute("/_authenticated/settings/organization")({
  head: () => pageHead("Organization", "Company details, contact information and branches."),
  component: OrganizationPage,
});

const SOCIAL_FIELDS: { key: keyof SocialLinks; label: string; placeholder: string }[] = [
  { key: "facebook", label: "Facebook page", placeholder: "facebook.com/youragency" },
  { key: "instagram", label: "Instagram", placeholder: "instagram.com/youragency" },
  { key: "youtube", label: "YouTube", placeholder: "youtube.com/@youragency" },
  { key: "tiktok", label: "TikTok", placeholder: "tiktok.com/@youragency" },
  { key: "whatsapp", label: "WhatsApp number", placeholder: "+8801XXXXXXXXX" },
];

function OrganizationPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "settings.manage");
  const queryClient = useQueryClient();
  const profile = useQuery(orgProfileQuery(orgId));
  const branches = useQuery(branchesQuery(orgId));
  const social = useQuery(socialLinksQuery(orgId));

  const [form, setForm] = useState<OrgProfileInput | null>(null);
  const [links, setLinks] = useState<SocialLinks | null>(null);

  useEffect(() => {
    if (profile.data && !form) {
      const p = profile.data;
      setForm({
        name: p.name,
        legal_name: p.legal_name,
        email: p.email,
        phone: p.phone,
        website: p.website,
        address: p.address,
        country: p.country,
      });
    }
  }, [profile.data, form]);
  useEffect(() => {
    if (social.data && !links) setLinks(social.data);
  }, [social.data, links]);

  const saveProfile = useMutation({
    mutationFn: (input: OrgProfileInput) => updateOrgProfile(orgId!, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["org-profile"] });
      void queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success("Company details saved");
    },
    onError: (e: Error) => toast.error("Could not save", { description: e.message }),
  });

  const saveLinks = useMutation({
    mutationFn: (value: SocialLinks) => saveSocialLinks(orgId!, value),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["social-links"] });
      toast.success("Social links saved");
    },
  });

  const set = (key: keyof OrgProfileInput, value: string) =>
    setForm((f) => (f ? { ...f, [key]: value || null } : f));

  return (
    <SettingsLayout
      title="Organization"
      description="Your agency's details. They appear on invoices, ticket itineraries and booking confirmations."
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Company details</CardTitle>
          <CardDescription>Saved to your workspace for everyone on the team.</CardDescription>
        </CardHeader>
        <CardContent>
          {!form ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <form
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!form.name.trim()) {
                  toast.error("The agency name is required");
                  return;
                }
                saveProfile.mutate(form);
              }}
            >
              <Field label="Agency name" id="name">
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  disabled={!canManage}
                  required
                />
              </Field>
              <Field label="Legal name" id="legal_name" hint="As registered, for invoices.">
                <Input
                  id="legal_name"
                  value={form.legal_name ?? ""}
                  onChange={(e) => set("legal_name", e.target.value)}
                  disabled={!canManage}
                />
              </Field>
              <Field label="Email" id="email">
                <Input
                  id="email"
                  type="email"
                  value={form.email ?? ""}
                  onChange={(e) => set("email", e.target.value)}
                  disabled={!canManage}
                />
              </Field>
              <Field label="Phone" id="phone">
                <Input
                  id="phone"
                  value={form.phone ?? ""}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="+8801XXXXXXXXX"
                  disabled={!canManage}
                />
              </Field>
              <Field label="Website" id="website">
                <Input
                  id="website"
                  value={form.website ?? ""}
                  onChange={(e) => set("website", e.target.value)}
                  disabled={!canManage}
                />
              </Field>
              <Field label="Country" id="country">
                <Input
                  id="country"
                  value={form.country ?? ""}
                  onChange={(e) => set("country", e.target.value)}
                  disabled={!canManage}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Office address" id="address">
                  <Textarea
                    id="address"
                    value={form.address ?? ""}
                    onChange={(e) => set("address", e.target.value)}
                    rows={2}
                    disabled={!canManage}
                  />
                </Field>
              </div>
              <div className="grid gap-2 text-sm text-muted-foreground sm:col-span-2 sm:grid-cols-3">
                <p>
                  Base currency:{" "}
                  <span className="font-medium text-foreground">{profile.data?.base_currency}</span>
                </p>
                <p>
                  Invoice prefix:{" "}
                  <span className="font-medium text-foreground">
                    {profile.data?.invoice_prefix}
                  </span>
                </p>
                <p>
                  Time zone:{" "}
                  <span className="font-medium text-foreground">{profile.data?.timezone}</span>
                </p>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={!canManage || saveProfile.isPending}>
                  Save company details
                </Button>
                {!canManage && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Changing these needs the settings permission.
                  </p>
                )}
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base">Social links</CardTitle>
              <SampleDataBadge />
            </div>
            <CardDescription>Printed in the footer of booking confirmations.</CardDescription>
          </CardHeader>
          <CardContent>
            {!links ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveLinks.mutate(links);
                }}
              >
                {SOCIAL_FIELDS.map((f) => (
                  <Field key={f.key} label={f.label} id={`social-${f.key}`}>
                    <Input
                      id={`social-${f.key}`}
                      value={links[f.key]}
                      placeholder={f.placeholder}
                      onChange={(e) => setLinks({ ...links, [f.key]: e.target.value })}
                      disabled={!canManage}
                    />
                  </Field>
                ))}
                <Button
                  type="submit"
                  variant="outline"
                  disabled={!canManage || saveLinks.isPending}
                >
                  Save links
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Branches</CardTitle>
            <CardDescription>Offices that share one set of books.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {branches.isLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : branches.data?.length ? (
              branches.data.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"
                >
                  <span className="truncate">
                    {b.name}
                    {b.code && <span className="ml-2 text-muted-foreground">{b.code}</span>}
                  </span>
                  <StatusBadge status={b.is_active ? "active" : "inactive"} />
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">No branches yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </SettingsLayout>
  );
}

function Field({
  label,
  id,
  hint,
  children,
}: {
  label: string;
  id: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
