import { createSampleCollection } from "@/lib/mock/mock-store";
import { seedVisaRequirements } from "@/lib/mock/catalogue.mock";

export type VisaRequirement = {
  id: string;
  country: string;
  visa_type: string;
  processing_days: string;
  embassy_fee: number;
  service_fee: number;
  validity: string;
  documents: string[];
  notes: string;
};

const store = createSampleCollection<VisaRequirement>("visa-requirements", seedVisaRequirements);

export function visaRequirementsQuery(orgId: string | undefined) {
  return {
    queryKey: ["visa-requirements", orgId] as const,
    enabled: !!orgId,
    queryFn: () => store.list(orgId!),
  };
}

export const createVisaRequirement = (orgId: string, v: Omit<VisaRequirement, "id">) =>
  store.create(orgId, v);
export const updateVisaRequirement = (orgId: string, id: string, v: Partial<VisaRequirement>) =>
  store.update(orgId, id, v);
export const deleteVisaRequirement = (orgId: string, id: string) => store.remove(orgId, id);
