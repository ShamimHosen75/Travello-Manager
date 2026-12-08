import { createSampleRecord } from "@/lib/mock/mock-store";
import { DEFAULT_AUTOMATIONS } from "@/lib/mock/catalogue.mock";

export type AutomationEvent =
  | "booking_confirmed"
  | "ticket_issued"
  | "hold_expiring"
  | "visa_approved"
  | "visa_rejected"
  | "payment_received"
  | "package_departing";

export type AutomationAction = "client_whatsapp" | "client_email" | "team_alert" | "webhook";

export const AUTOMATION_EVENTS: {
  id: AutomationEvent;
  label: string;
  actions: AutomationAction[];
}[] = [
  {
    id: "booking_confirmed",
    label: "Booking confirmed",
    actions: ["client_whatsapp", "client_email", "webhook"],
  },
  {
    id: "ticket_issued",
    label: "Ticket issued",
    actions: ["client_whatsapp", "client_email", "webhook"],
  },
  {
    id: "hold_expiring",
    label: "Hold expires in 24 hours",
    actions: ["client_whatsapp", "team_alert"],
  },
  {
    id: "visa_approved",
    label: "Visa approved",
    actions: ["client_whatsapp", "team_alert", "webhook"],
  },
  { id: "visa_rejected", label: "Visa refused", actions: ["team_alert", "webhook"] },
  {
    id: "payment_received",
    label: "Client payment received",
    actions: ["client_whatsapp", "client_email", "team_alert", "webhook"],
  },
  {
    id: "package_departing",
    label: "Package departs in 3 days",
    actions: ["client_whatsapp", "team_alert"],
  },
];

export const ACTION_LABELS: Record<AutomationAction, string> = {
  client_whatsapp: "WhatsApp to the client",
  client_email: "Email to the client",
  team_alert: "Alert to the team",
  webhook: "Webhooks",
};

export type AutomationSettings = {
  enabled: Record<AutomationEvent, Partial<Record<AutomationAction, boolean>>>;
  aiReplies: boolean;
};

const store = createSampleRecord<AutomationSettings>("automations", () => DEFAULT_AUTOMATIONS);

export function automationsQuery(orgId: string | undefined) {
  return {
    queryKey: ["automations", orgId] as const,
    enabled: !!orgId,
    queryFn: () => store.get(orgId!),
  };
}

export const saveAutomations = (orgId: string, value: AutomationSettings) =>
  store.save(orgId, value);
