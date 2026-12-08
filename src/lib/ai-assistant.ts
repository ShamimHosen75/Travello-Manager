import { createSampleRecord } from "@/lib/mock/mock-store";
import { DEFAULT_AI_ASSISTANT } from "@/lib/mock/settings.mock";
import type { ConnectionMode } from "@/lib/connection-mode";

export type AiAssistantSettings = {
  mode: ConnectionMode;
  draftItineraries: boolean;
  replyToWhatsApp: boolean;
  summariseLeads: boolean;
  tone: "friendly" | "formal";
};

const store = createSampleRecord<AiAssistantSettings>("ai-assistant", () => DEFAULT_AI_ASSISTANT);

export function aiAssistantQuery(orgId: string | undefined) {
  return {
    queryKey: ["ai-assistant", orgId] as const,
    enabled: !!orgId,
    queryFn: () => store.get(orgId!),
  };
}

export const saveAiAssistant = (orgId: string, value: AiAssistantSettings) =>
  store.save(orgId, value);
