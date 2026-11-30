/**
 * Copy and data for the public landing page ("/").
 *
 * Everything a marketer is likely to change lives here: pricing, testimonials,
 * FAQ, feature list. The section components only render this data.
 */
import {
  BarChart3,
  BookOpen,
  Building2,
  FileCheck2,
  Megaphone,
  Plane,
  ShieldCheck,
  Stamp,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type Feature = {
  icon: LucideIcon;
  title: string;
  body: string;
  points: string[];
};

export const features: Feature[] = [
  {
    icon: Plane,
    title: "Air ticketing",
    body: "Issue, reissue, void and refund tickets with the full profit trail kept intact.",
    points: [
      "Fare, tax and commission per segment",
      "Reissue and refund history",
      "Airline and supplier dues",
    ],
  },
  {
    icon: Stamp,
    title: "Visa processing",
    body: "Track every application from document checklist to embassy decision.",
    points: ["Passport custody log", "Embassy and service fees", "Status updates for each client"],
  },
  {
    icon: Building2,
    title: "Tour packages & Hajj/Umrah",
    body: "Build packages, take bookings and see the margin on every traveller.",
    points: ["Package costing", "Group and individual bookings", "Instalment collection"],
  },
  {
    icon: Wallet,
    title: "Invoicing & payments",
    body: "Bill clients in BDT, take partial payments and allocate one receipt across many invoices.",
    points: ["Cash, bank, bKash and Nagad", "Client credit limits", "Printable invoices"],
  },
  {
    icon: BookOpen,
    title: "Double-entry accounting",
    body: "Every sale and payment posts to the ledger, so your balances always add up.",
    points: ["Journal, ledger and trial balance", "Supplier payables", "Profit by service line"],
  },
  {
    icon: Megaphone,
    title: "CRM & lead capture",
    body: "Pull leads from Meta ads and WhatsApp into one list and follow them up.",
    points: ["Meta lead forms", "WhatsApp inbox leads", "Campaign tracking"],
  },
  {
    icon: Users,
    title: "Clients, agents & sub-agents",
    body: "Separate ledgers for corporate, retail, agent and sub-agent accounts.",
    points: ["Statements on demand", "Outstanding dues at a glance", "Agent commission"],
  },
  {
    icon: ShieldCheck,
    title: "Roles & audit trail",
    body: "Give each staff member only the access they need, and see who changed what.",
    points: ["Owner, admin, manager, staff roles", "Database-level security", "Full audit log"],
  },
];

export const stats = [
  { value: 8, suffix: "+", label: "Modules in one workspace" },
  { value: 99.9, suffix: "%", label: "Uptime target", decimals: 1 },
  { value: 24, suffix: "/7", label: "Access from anywhere" },
  { value: 0, suffix: "", label: "Spreadsheets needed to close your month" },
];

export const steps = [
  {
    icon: FileCheck2,
    title: "Create your workspace",
    body: "Sign up, name your agency and invite your team. It takes about two minutes.",
  },
  {
    icon: Users,
    title: "Add clients and suppliers",
    body: "Import your existing clients, airlines and suppliers, with opening balances.",
  },
  {
    icon: Plane,
    title: "Sell tickets, visas and tours",
    body: "Record each sale once. Invoices, dues and ledger entries are created for you.",
  },
  {
    icon: BarChart3,
    title: "Watch the business grow",
    body: "See profit, receivables and payables live on your dashboard, every day.",
  },
];

/**
 * PLACEHOLDER TESTIMONIALS.
 * These are sample quotes written for the design. Replace them with real,
 * permission-granted customer quotes before launch.
 */
export const testimonials = [
  {
    quote:
      "We used to reconcile airline dues in Excel every Thursday night. Now the ledger is always right and I can see what we owe in one click.",
    name: "Rafiq Ahmed",
    role: "Managing Director",
    company: "SkyBridge Travels, Dhaka",
  },
  {
    quote:
      "Visa files used to get lost between desks. Every passport and every status is tracked now, and clients get answers straight away.",
    name: "Nusrat Jahan",
    role: "Visa Operations Lead",
    company: "Green Crescent Tours, Chattogram",
  },
  {
    quote:
      "Our Umrah packages finally show real margins per pilgrim. Instalment collection is much easier to follow.",
    name: "Mahmudul Hasan",
    role: "Founder",
    company: "Al-Noor Hajj Services, Sylhet",
  },
  {
    quote:
      "Setting roles for each staff member was simple. Juniors issue tickets, and only managers can touch refunds.",
    name: "Farhana Islam",
    role: "Operations Manager",
    company: "Bay of Bengal Holidays, Cox's Bazar",
  },
  {
    quote:
      "Leads from our Facebook ads land in one list now. We follow up faster and convert more.",
    name: "Tanvir Chowdhury",
    role: "Sales Head",
    company: "TripNest BD, Dhaka",
  },
  {
    quote:
      "Month-end used to take three days. With proper double-entry books we close it in an afternoon.",
    name: "Shirin Akter",
    role: "Chief Accountant",
    company: "Royal Wings Travel, Khulna",
  },
];

/**
 * PLACEHOLDER PRICING (BDT). Edit prices, limits and features here.
 * `yearly` is the per-month price when billed yearly.
 */
export type Plan = {
  name: string;
  description: string;
  monthly: number;
  yearly: number;
  features: string[];
  cta: string;
  highlighted?: boolean;
};

export const plans: Plan[] = [
  {
    name: "Starter",
    description: "For small agencies getting off spreadsheets.",
    monthly: 1499,
    yearly: 1199,
    features: [
      "Up to 3 users",
      "Ticketing and visa",
      "Invoices and payments",
      "Basic reports",
      "Email support",
    ],
    cta: "Start free trial",
  },
  {
    name: "Growth",
    description: "For busy agencies with a full team.",
    monthly: 3999,
    yearly: 3199,
    features: [
      "Up to 15 users",
      "Everything in Starter",
      "Tour packages and Hajj/Umrah",
      "Double-entry accounting",
      "CRM, Meta and WhatsApp leads",
      "Roles and audit log",
      "Priority support",
    ],
    cta: "Start free trial",
    highlighted: true,
  },
  {
    name: "Enterprise",
    description: "For multi-branch agencies and groups.",
    monthly: 9999,
    yearly: 7999,
    features: [
      "Unlimited users",
      "Everything in Growth",
      "Multiple branches",
      "API access and integrations",
      "Data migration help",
      "Dedicated account manager",
    ],
    cta: "Talk to sales",
  },
];

export const faqs = [
  {
    q: "Is there a free trial?",
    a: "Yes. Every plan starts with a 14-day free trial. No card is needed to start.",
  },
  {
    q: "Can I pay in Bangladeshi Taka?",
    a: "Yes. All plans are priced in BDT and you can pay by bank transfer, bKash or card.",
  },
  {
    q: "Is my agency's data kept separate from other agencies?",
    a: "Yes. Each agency gets its own workspace, and access rules are enforced in the database itself, not just in the app.",
  },
  {
    q: "Can I bring in my existing clients and balances?",
    a: "Yes. You can add clients, suppliers and opening balances when you set up. On the Enterprise plan we help you migrate.",
  },
  {
    q: "Does it work on mobile?",
    a: "Travello-Manager runs in any modern browser on phone, tablet or desktop. A dedicated Android app is on the roadmap.",
  },
  {
    q: "Can I limit what my staff can see and do?",
    a: "Yes. Assign roles such as owner, admin, manager or staff, and every important change is recorded in the audit log.",
  },
  {
    q: "Can I change or cancel my plan later?",
    a: "You can upgrade, downgrade or cancel at any time from your settings. Your data stays yours.",
  },
];

export const navLinks = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#testimonials", label: "Customers" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

export function formatBDT(amount: number): string {
  return `৳${amount.toLocaleString("en-IN")}`;
}
