import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { can, membershipQuery } from "@/lib/org";
import { createTeam, deleteTeam, membersQuery, teamsQuery, updateTeam } from "@/lib/admin";
import type { TeamRow } from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/admin/teams")({
  head: () => ({
    meta: [
      { title: "Teams Management — Travello-Manager" },
      {
        name: "description",
        content: "How your agency is grouped for ticketing, visa and package delivery.",
      },
      { property: "og:title", content: "Teams Management — Travello-Manager" },
      { property: "og:description", content: "Group staff into teams with a lead." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TeamsPage,
});

function TeamsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canManage = can(membership, "user.manage");
  const [dialog, setDialog] = useState<{ open: boolean; team: TeamRow | null }>({
    open: false,
    team: null,
  });

  const teams = useQuery(teamsQuery(orgId));
  const members = useQuery(membersQuery(orgId));
  const queryClient = useQueryClient();

  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteTeam(id),
    onSuccess: () => {
      toast.success("Team removed");
      void queryClient.invalidateQueries({ queryKey: ["admin-teams"] });
    },
    onError: (e: Error) => toast.error("Could not remove the team", { description: e.message }),
  });

  const nameFor = (userId: string | null) =>
    members.data?.find((m) => m.user_id === userId)?.profiles?.full_name ?? "—";

  return (
    <AppShell title="Teams Management">
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Teams management</h2>
            <p className="text-sm text-muted-foreground">How the agency is grouped for delivery.</p>
          </div>
          {canManage && (
            <Button onClick={() => setDialog({ open: true, team: null })}>
              <Plus className="mr-2 h-4 w-4" />
              New team
            </Button>
          )}
        </div>

        {teams.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        ) : teams.data && teams.data.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {teams.data.map((t) => (
              <Card key={t.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{t.name}</CardTitle>
                    <Badge variant={t.is_active ? "secondary" : "outline"}>
                      {t.is_active ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <CardDescription>{t.description ?? "No description"}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p className="text-muted-foreground">Lead · {nameFor(t.lead_user_id)}</p>
                  <p className="text-muted-foreground">{t.team_members?.length ?? 0} members</p>
                  {canManage && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDialog({ open: true, team: t })}
                      >
                        Open
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeMutation.mutate(t.id)}
                        disabled={removeMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No teams yet. {canManage ? "Create one to group your staff." : ""}
            </CardContent>
          </Card>
        )}
      </div>

      {orgId && dialog.open && (
        <TeamDialog
          orgId={orgId}
          team={dialog.team}
          people={(members.data ?? []).map((m) => ({
            userId: m.user_id,
            name: m.profiles?.full_name ?? m.profiles?.email ?? "Unnamed",
          }))}
          onClose={() => setDialog({ open: false, team: null })}
        />
      )}
    </AppShell>
  );
}

function TeamDialog({
  orgId,
  team,
  people,
  onClose,
}: {
  orgId: string;
  team: TeamRow | null;
  people: { userId: string; name: string }[];
  onClose: () => void;
}) {
  const [name, setName] = useState(team?.name ?? "");
  const [description, setDescription] = useState(team?.description ?? "");
  const [lead, setLead] = useState(team?.lead_user_id ?? "none");
  const [isActive, setIsActive] = useState(team?.is_active ?? true);
  const [memberIds, setMemberIds] = useState<string[]>(
    (team?.team_members ?? []).map((m) => m.user_id),
  );
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      team
        ? updateTeam({
            teamId: team.id,
            name,
            description: description || null,
            leadUserId: lead === "none" ? null : lead,
            isActive,
            memberIds,
          })
        : createTeam({
            orgId,
            name,
            description: description || null,
            leadUserId: lead === "none" ? null : lead,
            memberIds,
          }).then(() => undefined),
    onSuccess: () => {
      toast.success(team ? "Team updated" : "Team created");
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["admin-teams"] });
    },
    onError: (e: Error) => toast.error("Could not save the team", { description: e.message }),
  });

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{team ? team.name : "New team"}</DialogTitle>
          <DialogDescription>
            Give the team a name, a lead and the people who belong to it.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="team-name">Name</Label>
            <Input id="team-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="team-desc">Description</Label>
            <Textarea
              id="team-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>Team lead</Label>
            <Select value={lead} onValueChange={setLead}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No lead</SelectItem>
                {people.map((p) => (
                  <SelectItem key={p.userId} value={p.userId}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Members</Label>
            <div className="max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
              {people.map((p) => (
                <label key={p.userId} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={memberIds.includes(p.userId)}
                    onCheckedChange={(v) =>
                      setMemberIds((prev) =>
                        v === true
                          ? [...new Set([...prev, p.userId])]
                          : prev.filter((id) => id !== p.userId),
                      )
                    }
                  />
                  {p.name}
                </label>
              ))}
            </div>
          </div>
          {team && (
            <div className="flex items-center justify-between rounded-md border px-3 py-2">
              <span className="text-sm">Team is active</span>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={!name.trim() || mutation.isPending}>
            {mutation.isPending ? "Saving…" : team ? "Save team" : "Create team"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
