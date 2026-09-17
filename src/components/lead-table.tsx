import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  LEAD_SOURCE_LABELS,
  LEAD_STATUS_LABELS,
  setLeadStatus,
  type LeadRow,
  type LeadStatus,
} from "@/lib/leads";

const STATUSES: LeadStatus[] = ["new", "contacted", "qualified", "converted", "lost"];

export function LeadTable({
  rows,
  canManage,
  showSource = true,
}: {
  rows: LeadRow[];
  canManage: boolean;
  showSource?: boolean;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (v: { id: string; status: LeadStatus }) => setLeadStatus(v.id, v.status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["marketing-leads-list"] });
      void queryClient.invalidateQueries({ queryKey: ["marketing-leads"] });
      toast.success("Lead updated");
    },
    onError: (e: Error) => toast.error("Could not update the lead", { description: e.message }),
  });

  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nothing here yet. Enquiries appear automatically once the account is connected.
      </p>
    );
  }

  return (
    <div className="max-w-full overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Received</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Contact</TableHead>
            {showSource && <TableHead>From</TableHead>}
            <TableHead>Campaign</TableHead>
            <TableHead className="min-w-40 sm:min-w-52">Message</TableHead>
            <TableHead className="w-40">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((lead) => (
            <TableRow key={lead.id}>
              <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                {new Date(lead.received_at).toLocaleString()}
              </TableCell>
              <TableCell className="font-medium">{lead.full_name ?? "—"}</TableCell>
              <TableCell className="text-sm">
                <div>{lead.phone ?? "—"}</div>
                {lead.email && <div className="text-xs text-muted-foreground">{lead.email}</div>}
              </TableCell>
              {showSource && (
                <TableCell>
                  <Badge variant="outline">{LEAD_SOURCE_LABELS[lead.source]}</Badge>
                </TableCell>
              )}
              <TableCell className="text-sm">
                {lead.campaign_name ?? lead.form_name ?? "—"}
                {lead.ad_name && (
                  <div className="text-xs text-muted-foreground">{lead.ad_name}</div>
                )}
              </TableCell>
              <TableCell className="max-w-72 truncate text-sm text-muted-foreground">
                {lead.message ?? "—"}
              </TableCell>
              <TableCell>
                {canManage ? (
                  <Select
                    value={lead.status}
                    onValueChange={(v) => mutation.mutate({ id: lead.id, status: v as LeadStatus })}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {LEAD_STATUS_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Badge variant={lead.status === "new" ? "default" : "secondary"}>
                    {LEAD_STATUS_LABELS[lead.status]}
                  </Badge>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
