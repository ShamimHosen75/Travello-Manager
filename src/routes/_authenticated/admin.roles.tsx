import { Fragment, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { can, membershipQuery } from "@/lib/org";
import {
  PERMISSION_CATEGORY_LABELS,
  createRole,
  permissionsQuery,
  rolesQuery,
  setRolePermissions,
} from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/admin/roles")({
  head: () => ({
    meta: [
      { title: "Roles & Permissions — Travello-Manager" },
      { name: "description", content: "Exactly what each role in your agency can see and do." },
      { property: "og:title", content: "Roles & Permissions — Travello-Manager" },
      { property: "og:description", content: "Define roles and the permissions behind them." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RolesPage,
});

function RolesPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "user.manage");
  const [open, setOpen] = useState(false);

  const roles = useQuery(rolesQuery(orgId));
  const permissions = useQuery(permissionsQuery());

  return (
    <AppShell title="Roles & Permissions">
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Roles &amp; permissions</h2>
            <p className="text-sm text-muted-foreground">Exactly what each role can see and do.</p>
          </div>
          {canManage && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New role
            </Button>
          )}
        </div>

        <Tabs defaultValue="roles">
          <TabsList>
            <TabsTrigger value="roles">Roles</TabsTrigger>
            <TabsTrigger value="matrix">Permission matrix</TabsTrigger>
          </TabsList>

          <TabsContent value="roles" className="mt-4">
            {roles.isLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {roles.data?.map((r) => (
                  <Card key={r.id}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base">{r.name}</CardTitle>
                        <Badge variant={r.is_system ? "secondary" : "outline"}>
                          {r.is_system ? "Standard" : "Custom"}
                        </Badge>
                      </div>
                      <CardDescription>{r.description ?? `${r.name} role`}</CardDescription>
                    </CardHeader>
                    <CardContent className="text-sm text-muted-foreground">
                      {r.role_permissions?.length ?? 0} permissions granted
                      {r.slug === membership?.role.slug && " · your role"}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="matrix" className="mt-4">
            <PermissionMatrix
              orgId={orgId}
              canManage={canManage}
              roles={roles.data ?? []}
              permissions={permissions.data ?? []}
              loading={roles.isLoading || permissions.isLoading}
            />
          </TabsContent>
        </Tabs>
      </div>

      {orgId && <NewRoleDialog orgId={orgId} open={open} onClose={() => setOpen(false)} />}
    </AppShell>
  );
}

function PermissionMatrix({
  orgId,
  canManage,
  roles,
  permissions,
  loading,
}: {
  orgId: string | undefined;
  canManage: boolean;
  roles: {
    id: string;
    name: string;
    is_system: boolean;
    role_permissions: { permission_code: string }[] | null;
  }[];
  permissions: { code: string; category: string; description: string | null }[];
  loading: boolean;
}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (v: { roleId: string; codes: string[] }) =>
      setRolePermissions(orgId!, v.roleId, v.codes),
    onSuccess: () => {
      toast.success("Permissions saved");
      void queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
      void queryClient.invalidateQueries({ queryKey: ["membership"] });
    },
    onError: (e: Error) => toast.error("Could not save permissions", { description: e.message }),
  });

  const grouped = useMemo(() => {
    const map = new Map<string, typeof permissions>();
    for (const p of permissions) {
      const list = map.get(p.category) ?? [];
      list.push(p);
      map.set(p.category, list);
    }
    return [...map.entries()];
  }, [permissions]);

  function toggle(role: (typeof roles)[number], code: string, checked: boolean) {
    const current = (role.role_permissions ?? []).map((p) => p.permission_code);
    const next = checked ? [...new Set([...current, code])] : current.filter((c) => c !== code);
    mutation.mutate({ roleId: role.id, codes: next });
  }

  if (loading) return <Skeleton className="h-64 w-full" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Permission matrix</CardTitle>
        <CardDescription>
          Standard roles are fixed. Tick or untick a permission on a custom role to change it — the
          change is enforced by the database, not just this screen.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-44 sm:min-w-60">Permission</TableHead>
              {roles.map((r) => (
                <TableHead key={r.id} className="whitespace-nowrap text-center">
                  {r.name}
                  {r.is_system && (
                    <span className="ml-1 text-xs text-muted-foreground">(fixed)</span>
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {grouped.map(([category, items]) => (
              <Fragment key={category}>
                <TableRow className="bg-muted/40">
                  <TableCell colSpan={roles.length + 1} className="text-xs font-semibold uppercase">
                    {PERMISSION_CATEGORY_LABELS[category] ?? category}
                  </TableCell>
                </TableRow>
                {items.map((p) => (
                  <TableRow key={p.code}>
                    <TableCell>
                      <span className="font-medium">{p.description ?? p.code}</span>
                      <span className="ml-2 text-xs text-muted-foreground">{p.code}</span>
                    </TableCell>
                    {roles.map((r) => {
                      const granted = (r.role_permissions ?? []).some(
                        (rp) => rp.permission_code === p.code,
                      );
                      const editable = canManage && !r.is_system;
                      return (
                        <TableCell key={r.id} className="text-center">
                          <Checkbox
                            checked={granted}
                            disabled={!editable || mutation.isPending}
                            onCheckedChange={(v) => toggle(r, p.code, v === true)}
                          />
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function NewRoleDialog({
  orgId,
  open,
  onClose,
}: {
  orgId: string;
  open: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [copyFrom, setCopyFrom] = useState("none");
  const queryClient = useQueryClient();
  const roles = useQuery(rolesQuery(orgId));

  const mutation = useMutation({
    mutationFn: () =>
      createRole({
        orgId,
        name,
        ...(description ? { description } : {}),
        ...(copyFrom !== "none" ? { copyFrom } : {}),
      }),
    onSuccess: () => {
      toast.success("Role created");
      setName("");
      setDescription("");
      setCopyFrom("none");
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
    },
    onError: (e: Error) => toast.error("Could not create the role", { description: e.message }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New role</DialogTitle>
          <DialogDescription>
            Start from scratch or copy the permissions of an existing role.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="role-name">Name</Label>
            <Input id="role-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="role-desc">Description</Label>
            <Textarea
              id="role-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>Copy permissions from</Label>
            <Select value={copyFrom} onValueChange={setCopyFrom}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Start empty</SelectItem>
                {roles.data?.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={!name.trim() || mutation.isPending}>
            {mutation.isPending ? "Saving…" : "Create role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
