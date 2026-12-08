import type { AutomationSettings } from "@/lib/automations";
import type { TravelDocument } from "@/lib/documents";
import type { Quotation } from "@/lib/quotations";
import type { VisaRequirement } from "@/lib/visa-requirements";
import { localDateISO } from "@/lib/utils";

/*
 * Sample records for modules without a backend yet. Names, fees and dates
 * are illustrative only, not real fares or embassy fees.
 */

const year = new Date().getFullYear();

export function seedQuotations(): Quotation[] {
  return [
    {
      id: "q1",
      quote_no: `QT-${year}-0004`,
      client_id: null,
      client_name: "Sample: Rahman family",
      service: "package",
      title: "Cox's Bazar 3 nights, family of 4",
      destination: "Cox's Bazar",
      travel_date: localDateISO(24),
      pax: 4,
      valid_until: localDateISO(5),
      status: "sent",
      items: [
        { description: "Dhaka–Cox's Bazar return air, per person", qty: 4, unit_price: 11_500 },
        { description: "Sea-view hotel, 3 nights, family room", qty: 1, unit_price: 27_000 },
        { description: "Airport transfers and Inani day trip", qty: 1, unit_price: 6_500 },
      ],
      discount: 2_000,
      notes: "Breakfast included. Fares held until the valid-until date.",
      created_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    },
    {
      id: "q2",
      quote_no: `QT-${year}-0003`,
      client_id: null,
      client_name: "Sample: Karim Traders Ltd",
      service: "air",
      title: "Dhaka–Dubai return, 2 executives",
      destination: "Dubai",
      travel_date: localDateISO(12),
      pax: 2,
      valid_until: localDateISO(2),
      status: "accepted",
      items: [{ description: "DAC–DXB return, economy, per person", qty: 2, unit_price: 58_900 }],
      discount: 0,
      notes: "",
      created_at: new Date(Date.now() - 4 * 86_400_000).toISOString(),
    },
    {
      id: "q3",
      quote_no: `QT-${year}-0002`,
      client_id: null,
      client_name: "Sample: Ayesha Siddiqua",
      service: "umrah",
      title: "Umrah 14 days, economy package",
      destination: "Makkah & Madinah",
      travel_date: localDateISO(60),
      pax: 2,
      valid_until: localDateISO(-3),
      status: "sent",
      items: [
        { description: "Umrah package, per person", qty: 2, unit_price: 145_000 },
        { description: "Umrah visa processing, per person", qty: 2, unit_price: 9_000 },
      ],
      discount: 5_000,
      notes: "Hotel 600 m from Haram.",
      created_at: new Date(Date.now() - 12 * 86_400_000).toISOString(),
    },
    {
      id: "q4",
      quote_no: `QT-${year}-0001`,
      client_id: null,
      client_name: "Sample: Hasan Mahmud",
      service: "visa",
      title: "Thailand tourist visa",
      destination: "Thailand",
      travel_date: null,
      pax: 1,
      valid_until: localDateISO(10),
      status: "draft",
      items: [
        { description: "Thailand tourist visa with service charge", qty: 1, unit_price: 6_500 },
      ],
      discount: 0,
      notes: "",
      created_at: new Date(Date.now() - 1 * 86_400_000).toISOString(),
    },
  ];
}

export function seedVisaRequirements(): VisaRequirement[] {
  const v = (
    id: string,
    country: string,
    visa_type: string,
    processing_days: string,
    embassy_fee: number,
    service_fee: number,
    validity: string,
    documents: string[],
    notes = "",
  ): VisaRequirement => ({
    id,
    country,
    visa_type,
    processing_days,
    embassy_fee,
    service_fee,
    validity,
    documents,
    notes,
  });
  const base = [
    "Passport valid for 6 months or more",
    "Two recent photos, white background",
    "Bank statement, last 6 months",
    "NID copy",
  ];
  return [
    v(
      "thailand",
      "Thailand",
      "Tourist (single entry)",
      "7–10 working days",
      4_000,
      1_500,
      "3 months",
      [...base, "Return air ticket booking", "Hotel booking"],
    ),
    v("malaysia", "Malaysia", "eVisa (tourist)", "3–5 working days", 3_200, 1_000, "3 months", [
      "Passport scan",
      "Photo",
      "Return ticket",
      "Hotel booking",
    ]),
    v(
      "singapore",
      "Singapore",
      "Tourist",
      "5–7 working days",
      4_500,
      1_500,
      "2 years, multiple entry",
      [...base, "Employment letter or trade licence"],
    ),
    v(
      "uae",
      "United Arab Emirates",
      "Tourist 30 days",
      "3–4 working days",
      11_000,
      1_500,
      "60 days",
      ["Passport scan", "Photo", "Return ticket"],
      "Price follows the sponsor's rate that week.",
    ),
    v("saudi", "Saudi Arabia", "Umrah", "5–7 working days", 9_000, 2_000, "90 days", [
      "Passport scan",
      "Photo",
      "Vaccination certificate",
      "Mahram proof for women under 45",
    ]),
    v(
      "india",
      "India",
      "Tourist (e-token)",
      "10–15 working days",
      800,
      700,
      "1 year, multiple entry",
      [...base, "Utility bill copy"],
    ),
    v("uk", "United Kingdom", "Standard visitor", "15–21 working days", 15_500, 4_000, "6 months", [
      ...base,
      "Tax returns, last 3 years",
      "Sponsor letter if sponsored",
      "Travel history pages",
    ]),
    v(
      "schengen",
      "Schengen (France)",
      "Short stay C",
      "15 working days",
      11_000,
      4_000,
      "Up to 90 days",
      [...base, "Travel insurance, €30,000 cover", "Flight and hotel booking", "Cover letter"],
    ),
  ];
}

export function seedDocuments(): TravelDocument[] {
  const d = (
    id: string,
    name: string,
    kind: TravelDocument["kind"],
    client_name: string,
    passenger_name: string,
    size_kb: number,
    daysAgo: number,
    expires_on: string | null = null,
  ): TravelDocument => ({
    id,
    name,
    kind,
    client_name,
    passenger_name,
    size_kb,
    uploaded_at: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
    expires_on,
  });
  return [
    d(
      "d1",
      "passport-rahman-a.pdf",
      "passport",
      "Sample: Rahman family",
      "Abdur Rahman",
      820,
      2,
      localDateISO(400),
    ),
    d(
      "d2",
      "passport-rahman-n.pdf",
      "passport",
      "Sample: Rahman family",
      "Nusrat Rahman",
      790,
      2,
      localDateISO(120),
    ),
    d(
      "d3",
      "uae-visa-karim.pdf",
      "visa",
      "Sample: Karim Traders Ltd",
      "Md. Karim",
      310,
      5,
      localDateISO(55),
    ),
    d("d4", "eticket-DAC-DXB.pdf", "ticket", "Sample: Karim Traders Ltd", "Md. Karim", 140, 5),
    d("d5", "coxs-hotel-voucher.pdf", "voucher", "Sample: Rahman family", "Abdur Rahman", 95, 1),
    d("d6", "photo-ayesha.jpg", "photo", "Sample: Ayesha Siddiqua", "Ayesha Siddiqua", 210, 9),
  ];
}

export const DEFAULT_AUTOMATIONS: AutomationSettings = {
  enabled: {
    booking_confirmed: { client_whatsapp: true, client_email: false, webhook: true },
    ticket_issued: { client_whatsapp: true, client_email: true, webhook: true },
    hold_expiring: { client_whatsapp: false, team_alert: true },
    visa_approved: { client_whatsapp: true, team_alert: true, webhook: false },
    visa_rejected: { team_alert: true, webhook: false },
    payment_received: {
      client_whatsapp: true,
      client_email: true,
      team_alert: false,
      webhook: true,
    },
    package_departing: { client_whatsapp: true, team_alert: false },
  },
  aiReplies: false,
};
