import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { can, membershipQuery } from "@/lib/org";
import {
  branchesQuery,
  membersQuery,
  rolesQuery,
  setMemberActive,
  setMemberBranch,
  setMemberRole,
} from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/admin/users")({
  head: () => ({
    meta: [
      { title: "User Management — Travello-Manager" },
      { name: "description", content: "Who works in your agency, their role, branch and access." },
      { property: "og:title", content: "User Management — Travello-Manager" },
      { property: "og:description", content: "Manage staff access for your travel agency." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UserManagementPage,
});

function UserManagementPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "user.manage");
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();

  const members = useQuery(membersQuery(orgId));
  const roles = useQuery(rolesQuery(orgId));
  const branches = useQuery(branchesQuery(orgId));

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-members"] });
    void queryClient.invalidateQueries({ queryKey: ["membership"] });
  };

  const roleMutation = useMutation({
    mutationFn: (v: { memberId: string; roleId: string }) =>
      setMemberRole(orgId!, v.memberId, v.roleId),
    onSuccess: () => {
      toast.success("Role updated");
      refresh();
    },
    onError: (e: Error) => toast.error("Could not change the role", { description: e.message }),
  });

  const branchMutation = useMutation({
    mutationFn: (v: { memberId: string; branchId: string | null }) =>
      setMemberBranch(orgId!, v.memberId, v.branchId),
    onSuccess: () => {
      toast.success("Branch updated");
      refresh();
    },
    onError: (e: Error) => toast.error("Could not change the branch", { description: e.message }),
  });

  const activeMutation = useMutation({
    mutationFn: (v: { memberId: string; active: boolean }) =>
      setMemberActive(orgId!, v.memberId, v.active),
    onSuccess: () => {
      toast.success("Access updated");
      refresh();
    },
    onError: (e: Error) => toast.error("Could not change access", { description: e.message }),
  });

  const rows = (members.data ?? []).filter((m) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (m.profiles?.full_name ?? "").toLowerCase().includes(q) ||
      (m.profiles?.email ?? "").toLowerCase().includes(q) ||
      (m.roles?.name ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <AppShell title="User Management">
      <Card>
        <CardHeader>
          <CardTitle>People in this workspace</CardTitle>
          <CardDescription>
            {canManage
              ? "Change someone's role or branch, or switch their access off. You cannot change your own."
              : "You can view the team. Changing access needs the user management permission."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            placeholder="Search by name, email or role"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-sm"
          />

          {members.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nobody matches that search.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Branch</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Access</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((m) => {
                    return (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">
                          {m.profiles?.full_name ?? "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {m.profiles?.email ?? "—"}
                        </TableCell>
                        <TableCell>
                          {canManage ? (
                            <Select
                              value={m.role_id}
                              onValueChange={(v) =>
                                roleMutation.mutate({ memberId: m.id, roleId: v })
                              }
                            >
                              <SelectTrigger className="w-40 sm:w-48">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {roles.data?.map((r) => (
                                  <SelectItem key={r.id} value={r.id}>
                                    {r.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge variant="secondary">{m.roles?.name ?? "—"}</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {canManage ? (
                            <Select
                              value={m.branch_id ?? "none"}
                              onValueChange={(v) =>
                                branchMutation.mutate({
                                  memberId: m.id,
                                  branchId: v === "none" ? null : v,
                                })
                              }
                            >
                              <SelectTrigger className="w-36 sm:w-44">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">No branch</SelectItem>
                                {branches.data?.map((b) => (
                                  <SelectItem key={b.id} value={b.id}>
                                    {b.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className="text-muted-foreground">{m.branches?.name ?? "—"}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(m.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          {canManage ? (
                            <Switch
                              checked={m.is_active}
                              onCheckedChange={(v) =>
                                activeMutation.mutate({ memberId: m.id, active: v })
                              }
                            />
                          ) : (
                            <Badge variant={m.is_active ? "secondary" : "outline"}>
                              {m.is_active ? "Active" : "Off"}
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            New staff join by signing up with your agency invite link; once they appear here you can
            set their role and branch.
          </p>
        </CardContent>
      </Card>
    </AppShell>
  );
}
