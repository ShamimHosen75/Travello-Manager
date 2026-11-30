import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Plus } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { can, membershipQuery } from "@/lib/org";
import {
  WEBHOOK_EVENTS,
  apiKeysQuery,
  createApiKey,
  createWebhook,
  deleteWebhook,
  revokeApiKey,
  setWebhookActive,
  webhooksQuery,
} from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/admin/api")({
  head: () => ({
    meta: [
      { title: "API & Webhooks — Travello-Manager" },
      {
        name: "description",
        content: "Let other systems read from and react to your agency workspace.",
      },
      { property: "og:title", content: "API & Webhooks — Travello-Manager" },
      { property: "og:description", content: "Manage API keys and event webhooks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ApiWebhooksPage,
});

function ApiWebhooksPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "settings.manage");

  return (
    <AppShell title="API & Webhooks">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">API &amp; webhooks</h2>
          <p className="text-sm text-muted-foreground">
            Let other systems read from and react to this workspace.
          </p>
        </div>

        {!canManage ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              API keys and webhooks are only visible to people with the settings permission.
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="keys">
            <TabsList>
              <TabsTrigger value="keys">API keys</TabsTrigger>
              <TabsTrigger value="hooks">Webhooks</TabsTrigger>
            </TabsList>
            <TabsContent value="keys" className="mt-4">
              <ApiKeys orgId={orgId} />
            </TabsContent>
            <TabsContent value="hooks" className="mt-4">
              <Webhooks orgId={orgId} />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppShell>
  );
}

function ApiKeys({ orgId }: { orgId: string | undefined }) {
  const keys = useQuery(apiKeysQuery(orgId));
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [environment, setEnvironment] = useState<"live" | "test">("live");
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () => createApiKey(orgId!, name, environment),
    onSuccess: (key) => {
      setCreated(key);
      setName("");
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["admin-api-keys"] });
    },
    onError: (e: Error) => toast.error("Could not create the key", { description: e.message }),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => revokeApiKey(orgId!, id),
    onSuccess: () => {
      toast.success("Key revoked");
      void queryClient.invalidateQueries({ queryKey: ["admin-api-keys"] });
    },
    onError: (e: Error) => toast.error("Could not revoke the key", { description: e.message }),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>API keys</CardTitle>
        <CardDescription>
          A key is shown once, at creation. Only a fingerprint is stored, so keep your copy
          somewhere safe.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create API key
        </Button>

        {created && (
          <div className="rounded-md border border-primary/40 bg-primary/5 p-3">
            <p className="text-sm font-medium">Copy your new key now</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 truncate rounded bg-muted px-2 py-1 text-xs">{created}</code>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(created);
                  toast.success("Copied");
                }}
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setCreated(null)}>
                Done
              </Button>
            </div>
          </div>
        )}

        {keys.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : keys.data && keys.data.length > 0 ? (
          <div className="space-y-2">
            {keys.data.map((k) => (
              <div
                key={k.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium">
                    {k.name}
                    <Badge variant="outline" className="ml-2">
                      {k.environment}
                    </Badge>
                    {k.revoked_at && (
                      <Badge variant="secondary" className="ml-2">
                        Revoked
                      </Badge>
                    )}
                  </div>
                  <code className="text-xs text-muted-foreground">{k.key_prefix}••••••••</code>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>Created {new Date(k.created_at).toLocaleDateString()}</span>
                  <span>
                    {k.last_used_at
                      ? `Used ${new Date(k.last_used_at).toLocaleDateString()}`
                      : "Never used"}
                  </span>
                  {!k.revoked_at && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => revokeMutation.mutate(k.id)}
                      disabled={revokeMutation.isPending}
                    >
                      Revoke
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No keys yet.</p>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create API key</DialogTitle>
            <DialogDescription>Name it after the system that will use it.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="key-name">Name</Label>
              <Input id="key-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Environment</Label>
              <Select
                value={environment}
                onValueChange={(v) => setEnvironment(v as "live" | "test")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="live">Production</SelectItem>
                  <SelectItem value="test">Staging</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={!name.trim() || createMutation.isPending}
            >
              {createMutation.isPending ? "Creating…" : "Create key"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function Webhooks({ orgId }: { orgId: string | undefined }) {
  const hooks = useQuery(webhooksQuery(orgId));
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>([]);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["admin-webhooks"] });

  const createMutation = useMutation({
    mutationFn: () => createWebhook({ orgId: orgId!, name, targetUrl: url, events }),
    onSuccess: () => {
      toast.success("Webhook added");
      setName("");
      setUrl("");
      setEvents([]);
      setOpen(false);
      refresh();
    },
    onError: (e: Error) => toast.error("Could not add the webhook", { description: e.message }),
  });

  const toggleMutation = useMutation({
    mutationFn: (v: { id: string; active: boolean }) => setWebhookActive(v.id, v.active),
    onSuccess: refresh,
    onError: (e: Error) => toast.error("Could not update the webhook", { description: e.message }),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteWebhook(id),
    onSuccess: () => {
      toast.success("Webhook removed");
      refresh();
    },
    onError: (e: Error) => toast.error("Could not remove the webhook", { description: e.message }),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Webhooks</CardTitle>
        <CardDescription>
          We post the chosen events to your address, signed with the shown secret.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add webhook
        </Button>

        {hooks.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : hooks.data && hooks.data.length > 0 ? (
          <div className="space-y-2">
            {hooks.data.map((h) => (
              <div key={h.id} className="space-y-2 rounded-md border px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{h.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{h.target_url}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={h.is_active}
                      onCheckedChange={(v) => toggleMutation.mutate({ id: h.id, active: v })}
                    />
                    <Button size="sm" variant="ghost" onClick={() => removeMutation.mutate(h.id)}>
                      Remove
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {h.events.map((e) => (
                    <Badge key={e} variant="outline">
                      {e}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Signing secret <code className="rounded bg-muted px-1">{h.secret}</code>
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No webhooks yet.</p>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add webhook</DialogTitle>
            <DialogDescription>
              Choose which events to send and where to send them.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="hook-name">Name</Label>
              <Input id="hook-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hook-url">Address</Label>
              <Input
                id="hook-url"
                placeholder="https://example.com/hooks/travello"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Events</Label>
              <div className="grid gap-2 rounded-md border p-3 sm:grid-cols-2">
                {WEBHOOK_EVENTS.map((e) => (
                  <label key={e} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={events.includes(e)}
                      onCheckedChange={(v) =>
                        setEvents((prev) =>
                          v === true ? [...prev, e] : prev.filter((x) => x !== e),
                        )
                      }
                    />
                    {e}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={
                !name.trim() || !url.trim() || events.length === 0 || createMutation.isPending
              }
            >
              {createMutation.isPending ? "Saving…" : "Add webhook"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
