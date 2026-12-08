import { createSampleRecord } from "@/lib/mock/mock-store";
import { DEFAULT_NOTIFICATIONS } from "@/lib/mock/settings.mock";

export type NotificationEvent =
  | "booking_created"
  | "payment_received"
  | "ticket_deadline"
  | "visa_status_changed"
  | "lead_received"
  | "passport_expiring"
  | "invoice_overdue";

export const NOTIFICATION_EVENTS: { id: NotificationEvent; label: string; hint: string }[] = [
  { id: "booking_created", label: "New booking", hint: "A booking or package is created." },
  { id: "payment_received", label: "Client payment received", hint: "A payment is recorded." },
  {
    id: "ticket_deadline",
    label: "Ticket time limit near",
    hint: "A held booking expires within 24 hours.",
  },
  {
    id: "visa_status_changed",
    label: "Visa approved or refused",
    hint: "An embassy decision is recorded.",
  },
  { id: "lead_received", label: "New lead", hint: "A Meta lead form or WhatsApp enquiry arrives." },
  {
    id: "passport_expiring",
    label: "Passport expiring",
    hint: "Less than six months before travel.",
  },
  {
    id: "invoice_overdue",
    label: "Invoice overdue",
    hint: "Once a day for invoices past their due date.",
  },
];

export type NotificationSettings = {
  channel: "whatsapp" | "email";
  teamNumber: string;
  teamEmail: string;
  events: Record<NotificationEvent, boolean>;
};

const store = createSampleRecord<NotificationSettings>(
  "notifications",
  () => DEFAULT_NOTIFICATIONS,
);

export function notificationSettingsQuery(orgId: string | undefined) {
  return {
    queryKey: ["notification-settings", orgId] as const,
    enabled: !!orgId,
    queryFn: () => store.get(orgId!),
  };
}

export const saveNotificationSettings = (orgId: string, value: NotificationSettings) =>
  store.save(orgId, value);
