import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { AgeingReport } from "@/components/reports/ageing-report";
import { can, membershipQuery } from "@/lib/org";
import { pageHead } from "@/lib/page-head";
import { receivablesQuery } from "@/lib/reports";

export const Route = createFileRoute("/_authenticated/reports/receivables")({
  head: () =>
    pageHead(
      "Receivables ageing",
      "What clients owe on posted invoices, by how long it is past due.",
    ),
  component: AgeingPage,
});

function AgeingPage() {
  const { data: membership } = useQuery(membershipQuery);
  const orgId = membership?.organization_id;
  const allowed = can(membership, "report.view");
  const docs = useQuery({ ...receivablesQuery(orgId), enabled: !!orgId && allowed });

  return (
    <AppShell title="Receivables ageing">
      <div className="space-y-6">
        <PageHeader
          title="Receivables ageing"
          description="What clients owe on posted invoices, by how long it is past due."
        />
        {!allowed ? (
          <NoAccess />
        ) : (
          <AgeingReport
            docs={docs.data}
            isLoading={docs.isLoading}
            error={docs.error}
            currency={membership?.organization.base_currency ?? "BDT"}
            partyLabel="Client"
            filename="receivables-ageing"
          />
        )}
      </div>
    </AppShell>
  );
}
