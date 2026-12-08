import { createSampleRecord } from "@/lib/mock/mock-store";
import { DEFAULT_CUSTOMER_DOCUMENTS } from "@/lib/mock/settings.mock";

/** Text printed on invoices, ticket itineraries and booking confirmations. */
export type CustomerDocumentSettings = {
  letterhead: string;
  footer: string;
  refundPolicy: string;
  cancellationPolicy: string;
  visaDisclaimer: string;
  showBankDetails: boolean;
};

const store = createSampleRecord<CustomerDocumentSettings>(
  "customer-documents",
  () => DEFAULT_CUSTOMER_DOCUMENTS,
);

export function customerDocumentsQuery(orgId: string | undefined) {
  return {
    queryKey: ["customer-documents", orgId] as const,
    enabled: !!orgId,
    queryFn: () => store.get(orgId!),
  };
}

export const saveCustomerDocuments = (orgId: string, value: CustomerDocumentSettings) =>
  store.save(orgId, value);
