import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, FolderOpen, HardDrive, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { DataTable } from "@/components/data-table/data-table";
import { StatusBadge } from "@/components/data-table/status-badge";
import { StatCard } from "@/components/dashboard-stats";
import { PageHeader } from "@/components/page-header";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DOCUMENT_KIND_LABELS,
  deleteDocument,
  documentsQuery,
  type TravelDocument,
} from "@/lib/documents";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import { passportState } from "@/lib/passengers";

export const Route = createFileRoute("/_authenticated/documents")({
  head: () => pageHead("Documents", "Passport scans, visas, e-tickets and vouchers in one place."),
  component: DocumentsPage,
});

function size(kb: number) {
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

function DocumentsPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const canDelete = can(membership, "document.delete");
  const docs = useQuery(documentsQuery(orgId));
  const queryClient = useQueryClient();
  const rows = docs.data ?? [];
  const totalKb = rows.reduce((s, d) => s + d.size_kb, 0);
  const expiring = rows.filter(
    (d) => d.expires_on && passportState(d.expires_on) !== "valid",
  ).length;

  const remove = useMutation({
    mutationFn: (id: string) => deleteDocument(orgId!, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document removed");
    },
  });

  return (
    <AppShell title="Documents">
      <div className="space-y-6">
        <PageHeader
          title="Documents"
          description="Passport scans, visa copies, e-tickets and vouchers for every client, so nobody hunts through WhatsApp for them."
          meta={<SampleDataBadge />}
          actions={
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button disabled>
                    <Upload />
                    Upload
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                Uploads arrive with file storage, which is next on the roadmap.
              </TooltipContent>
            </Tooltip>
          }
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard tone="blue" icon={FolderOpen} label="Documents" value={rows.length}>
            Across all clients
          </StatCard>
          <StatCard tone="orange" icon={FileText} label="Expiring within 6 months" value={expiring}>
            Passports and visas
          </StatCard>
          <StatCard tone="cyan" icon={HardDrive} label="Storage used" value={size(totalKb)}>
            Of your plan's allowance
          </StatCard>
        </div>
        <DataTable<TravelDocument>
          rows={rows}
          isLoading={docs.isLoading}
          error={docs.error}
          getRowId={(d) => d.id}
          searchText={(d) => `${d.name} ${d.client_name} ${d.passenger_name}`}
          searchPlaceholder="Search files, clients or passengers"
          filters={[
            {
              id: "kind",
              label: "Types",
              options: Object.entries(DOCUMENT_KIND_LABELS).map(([value, label]) => ({
                value,
                label,
              })),
              getValue: (d) => d.kind,
            },
          ]}
          columns={[
            {
              id: "name",
              header: "File",
              primary: true,
              cell: (d) => (
                <span className="inline-flex items-center gap-2 font-medium">
                  <FileText className="size-4 text-muted-foreground" />
                  {d.name}
                </span>
              ),
            },
            { id: "kind", header: "Type", cell: (d) => DOCUMENT_KIND_LABELS[d.kind] },
            { id: "client", header: "Client", cell: (d) => d.client_name },
            {
              id: "passenger",
              header: "Passenger",
              hideOnMobile: true,
              cell: (d) => d.passenger_name,
            },
            {
              id: "expires",
              header: "Expires",
              cell: (d) => {
                if (!d.expires_on) return <span className="text-muted-foreground">—</span>;
                const s = passportState(d.expires_on);
                return (
                  <StatusBadge
                    status={s === "valid" ? "active" : s === "expired" ? "expired" : "due_soon"}
                    label={d.expires_on}
                  />
                );
              },
            },
            {
              id: "size",
              header: "Size",
              align: "right",
              hideOnMobile: true,
              cell: (d) => size(d.size_kb),
            },
            {
              id: "actions",
              header: "",
              align: "right",
              hideOnMobile: true,
              cell: (d) =>
                canDelete ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Remove ${d.name}`}
                    onClick={() => remove.mutate(d.id)}
                  >
                    <Trash2 />
                  </Button>
                ) : null,
            },
          ]}
        />
      </div>
    </AppShell>
  );
}
