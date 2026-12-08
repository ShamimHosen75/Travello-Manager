import type { SocialLinks } from "@/lib/settings";
import type { NotificationSettings } from "@/lib/notifications";
import type { CustomerDocumentSettings } from "@/lib/customer-documents";
import type { GatewaySettings } from "@/lib/payment-gateways";
import type { AiAssistantSettings } from "@/lib/ai-assistant";
import type { SignInEvent } from "@/lib/security";

export const DEFAULT_SOCIAL_LINKS: SocialLinks = {
  facebook: "",
  instagram: "",
  youtube: "",
  tiktok: "",
  whatsapp: "",
};

export const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  channel: "whatsapp",
  teamNumber: "",
  teamEmail: "",
  events: {
    booking_created: true,
    payment_received: true,
    ticket_deadline: true,
    visa_status_changed: false,
    lead_received: true,
    passport_expiring: false,
    invoice_overdue: false,
  },
};

export const DEFAULT_CUSTOMER_DOCUMENTS: CustomerDocumentSettings = {
  letterhead: "",
  footer: "Thank you for travelling with us.",
  refundPolicy:
    "Refunds follow the airline fare rules. Airline penalties and our service charge are not refundable.",
  cancellationPolicy:
    "Package cancellations within 15 days of departure lose the deposit. Hotel no-shows are charged in full.",
  visaDisclaimer:
    "The embassy decides every visa. Embassy and service fees are not refundable if a visa is refused.",
  showBankDetails: true,
};

export const DEFAULT_GATEWAYS: GatewaySettings = {
  bkash: { enabled: false, mode: "test", merchantId: "" },
  nagad: { enabled: false, mode: "test", merchantId: "" },
  sslcommerz: { enabled: false, mode: "test", merchantId: "" },
};

export const DEFAULT_AI_ASSISTANT: AiAssistantSettings = {
  mode: "test",
  draftItineraries: true,
  replyToWhatsApp: false,
  summariseLeads: true,
  tone: "friendly",
};

/** Sample sign-in history; the auth provider does not expose one to the browser yet. */
export function sampleSignIns(email: string): SignInEvent[] {
  const now = Date.now();
  const hour = 3_600_000;
  return [
    {
      id: "s1",
      at: new Date(now - 2 * hour).toISOString(),
      user: email,
      event: "Signed in",
      place: "Dhaka, BD",
      browser: "Chrome on Windows",
    },
    {
      id: "s2",
      at: new Date(now - 26 * hour).toISOString(),
      user: email,
      event: "Signed in",
      place: "Dhaka, BD",
      browser: "Safari on iPhone",
    },
    {
      id: "s3",
      at: new Date(now - 50 * hour).toISOString(),
      user: email,
      event: "Wrong password",
      place: "Chattogram, BD",
      browser: "Chrome on Android",
    },
    {
      id: "s4",
      at: new Date(now - 98 * hour).toISOString(),
      user: email,
      event: "Password changed",
      place: "Dhaka, BD",
      browser: "Chrome on Windows",
    },
  ];
}
