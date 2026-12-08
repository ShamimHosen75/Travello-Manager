import { createSampleCollection } from "@/lib/mock/mock-store";
import { seedDocuments } from "@/lib/mock/catalogue.mock";

export type DocumentKind = "passport" | "visa" | "ticket" | "voucher" | "photo" | "other";

export const DOCUMENT_KIND_LABELS: Record<DocumentKind, string> = {
  passport: "Passport scan",
  visa: "Visa copy",
  ticket: "E-ticket",
  voucher: "Hotel / tour voucher",
  photo: "Photo",
  other: "Other",
};

export type TravelDocument = {
  id: string;
  name: string;
  kind: DocumentKind;
  client_name: string;
  passenger_name: string;
  size_kb: number;
  uploaded_at: string;
  expires_on: string | null;
};

const store = createSampleCollection<TravelDocument>("documents", seedDocuments);

export function documentsQuery(orgId: string | undefined) {
  return {
    queryKey: ["documents", orgId] as const,
    enabled: !!orgId,
    queryFn: () => store.list(orgId!),
  };
}

export const deleteDocument = (orgId: string, id: string) => store.remove(orgId, id);
