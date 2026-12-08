import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { SettingsLayout } from "@/components/settings/settings-layout";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { StatusBadge } from "@/components/data-table/status-badge";
import { DataTable } from "@/components/data-table/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/page-head";
import {
  MIN_PASSWORD_LENGTH,
  changePassword,
  currentUserQuery,
  passwordProblem,
  signInHistoryQuery,
  signOutDevices,
} from "@/lib/security";

export const Route = createFileRoute("/_authenticated/settings/security")({
  head: () => pageHead("Login security", "Your password, signed-in devices and recent sign-ins."),
  component: SecurityPage,
});

function SecurityPage() {
  const user = useQuery(currentUserQuery());
  const history = useQuery(signInHistoryQuery(user.data?.email ?? undefined));
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");

  const password = useMutation({
    mutationFn: () => changePassword(current, next),
    onSuccess: () => {
      setCurrent("");
      setNext("");
      setRepeat("");
      toast.success("Password changed");
    },
    onError: (e: Error) => toast.error("Password not changed", { description: e.message }),
  });

  const signOut = useMutation({
    mutationFn: signOutDevices,
    onSuccess: async (_, scope) => {
      if (scope === "global") {
        queryClient.clear();
        await navigate({ to: "/auth", replace: true });
        return;
      }
      toast.success("Signed out of your other devices");
    },
    onError: (e: Error) => toast.error("Could not sign out", { description: e.message }),
  });

  return (
    <SettingsLayout title="Login security" description={`Signed in as ${user.data?.email ?? "…"}.`}>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base">Two-step login</CardTitle>
            <SampleDataBadge />
          </div>
          <CardDescription>
            A 6-digit code from an app on your phone, after your password.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-muted-foreground" />
            <StatusBadge status="inactive" label="Off" />
            Two-step login arrives with the move to the new sign-in system.
          </p>
          <Button variant="outline" disabled>
            Set up two-step login
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="max-w-md space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const problem = passwordProblem(next, repeat);
              if (problem) {
                toast.error(problem);
                return;
              }
              password.mutate();
            }}
          >
            <PasswordField
              id="current"
              label="Current password"
              value={current}
              onChange={setCurrent}
              autoComplete="current-password"
            />
            <PasswordField
              id="new"
              label="New password"
              value={next}
              onChange={setNext}
              autoComplete="new-password"
              hint={`At least ${MIN_PASSWORD_LENGTH} characters. A short sentence works well.`}
            />
            <PasswordField
              id="repeat"
              label="Repeat the new password"
              value={repeat}
              onChange={setRepeat}
              autoComplete="new-password"
            />
            <Button type="submit" disabled={password.isPending || !current || !next}>
              Change password
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Signed-in devices</CardTitle>
          <CardDescription>
            Lost a phone, or signed in on a shared computer? Sign those devices out.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={signOut.isPending}
            onClick={() => signOut.mutate("others")}
          >
            Sign out of other devices
          </Button>
          <Button
            variant="destructive"
            disabled={signOut.isPending}
            onClick={() => signOut.mutate("global")}
          >
            Sign out of all devices
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base">Your recent sign-ins</CardTitle>
            <SampleDataBadge />
          </div>
          <CardDescription>The last 20 sign-ins to your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={history.data ?? []}
            isLoading={history.isLoading}
            error={history.error}
            getRowId={(r) => r.id}
            columns={[
              {
                id: "at",
                header: "When",
                primary: true,
                cell: (r) => new Date(r.at).toLocaleString(),
              },
              {
                id: "event",
                header: "What happened",
                cell: (r) => (
                  <StatusBadge
                    status={r.event === "Wrong password" ? "failed" : "active"}
                    label={r.event}
                  />
                ),
              },
              { id: "place", header: "From where", cell: (r) => r.place },
              { id: "browser", header: "Browser", cell: (r) => r.browser },
            ]}
          />
        </CardContent>
      </Card>
    </SettingsLayout>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  hint,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  autoComplete: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
