import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Dot } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { auditLogsQuery } from "@/lib/admin";

/** Turns an audit action such as "visa.approve" into "Visa approve". */
function describe(action: string) {
  const text = action.replace(/[._]/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The latest changes from the audit log. */
export function RecentActivity({ orgId }: { orgId: string }) {
  const logs = useQuery(auditLogsQuery(orgId));
  const rows = (logs.data ?? []).slice(0, 8);

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">Recent activity</CardTitle>
          <CardDescription>The latest changes your team made.</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/admin/audit">
            Audit log
            <ArrowRight />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="flex-1">
        {logs.isLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : rows.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">No activity recorded yet.</p>
        ) : (
          <ul className="space-y-1">
            {rows.map((r) => (
              <li key={r.id} className="flex items-start gap-1 text-sm">
                <Dot className="mt-0.5 size-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate first-letter:uppercase">
                  {describe(r.action)}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
