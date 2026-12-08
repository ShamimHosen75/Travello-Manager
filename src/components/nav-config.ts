import {
  Activity,
  Bell,
  AlarmClock,
  BarChart3,
  BookOpen,
  BookUser,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  FileBarChart,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HandCoins,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LineChart,
  Megaphone,
  MessageCircle,
  NotebookPen,
  Package,
  Palette,
  PieChart,
  Plane,
  PlaneTakeoff,
  Radar,
  Receipt,
  RotateCcw,
  Scale,
  ScrollText,
  Send,
  Settings,
  Sparkles,
  ShieldCheck,
  Stamp,
  Truck,
  UserCog,
  UserPlus,
  Users,
  UsersRound,
  Wallet,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type { FileRouteTypes } from "@/routeTree.gen";

export type NavPath = FileRouteTypes["to"];

export type NavItem = {
  label: string;
  icon: LucideIcon;
  to: NavPath;
  /** Permission code needed to see the item. Leave out for pages every member can open. */
  permission?: string;
  badge?: string;
};

export type NavGroup = {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
};

export type NavEntry = ({ kind: "link" } & NavItem) | ({ kind: "group" } & NavGroup);

export const NAV: NavEntry[] = [
  { kind: "link", label: "Dashboard", icon: LayoutDashboard, to: "/dashboard" },
  {
    kind: "group",
    id: "sales",
    label: "Sales & Bookings",
    icon: CalendarClock,
    items: [
      { label: "Bookings", icon: CalendarClock, to: "/bookings" },
      { label: "Air Tickets", icon: Plane, to: "/tickets", permission: "ticket.view" },
      { label: "Visa Processing", icon: Stamp, to: "/visa", permission: "visa.view" },
      { label: "Tour Packages", icon: Package, to: "/packages", permission: "package.view" },
      { label: "Quotations", icon: ClipboardList, to: "/quotations", badge: "New" },
      { label: "Refunds & changes", icon: RotateCcw, to: "/refunds" },
      { label: "Deadlines", icon: AlarmClock, to: "/deadlines" },
      { label: "Flight & Hotel Rates", icon: Radar, to: "/gds" },
    ],
  },
  {
    kind: "group",
    id: "catalogue",
    label: "Catalogue",
    icon: PlaneTakeoff,
    items: [
      { label: "Airlines & fares", icon: PlaneTakeoff, to: "/airlines" },
      { label: "Visa requirements", icon: ClipboardCheck, to: "/visa/requirements" },
      { label: "Documents", icon: FolderOpen, to: "/documents" },
    ],
  },
  {
    kind: "group",
    id: "customers",
    label: "Customers",
    icon: Users,
    items: [
      { label: "Clients", icon: Users, to: "/clients" },
      { label: "Passengers", icon: BookUser, to: "/passengers" },
      { label: "WhatsApp inbox", icon: MessageCircle, to: "/marketing/whatsapp" },
      { label: "Client ledger", icon: BookOpen, to: "/clients/ledger" },
    ],
  },
  {
    kind: "group",
    id: "finance",
    label: "Finance",
    icon: Wallet,
    items: [
      { label: "Invoices", icon: FileText, to: "/invoices", permission: "invoice.view" },
      { label: "Client Payments", icon: Wallet, to: "/payments", permission: "payment.view" },
      {
        label: "Suppliers",
        icon: Truck,
        to: "/suppliers",
        permission: "supplier.view",
      },
      { label: "Supplier Ledger", icon: BookOpen, to: "/suppliers/ledger" },
      { label: "Visa Ledger", icon: BookOpen, to: "/visa/ledger" },
      { label: "Expenses", icon: Receipt, to: "/expenses", permission: "expense.view" },
      { label: "Accounting", icon: BookOpen, to: "/accounting", permission: "accounting.view" },
      { label: "Financial Accounts", icon: Landmark, to: "/accounts" },
      { label: "Journal", icon: NotebookPen, to: "/journal", permission: "accounting.view" },
      { label: "General Ledger", icon: Scale, to: "/ledger", permission: "accounting.view" },
    ],
  },
  {
    kind: "group",
    id: "reports",
    label: "Reports",
    icon: FileBarChart,
    items: [
      { label: "Overview", icon: FileBarChart, to: "/reports", permission: "report.view" },
      {
        label: "Profit & loss",
        icon: LineChart,
        to: "/reports/profit-loss",
        permission: "report.view_profit",
      },
      {
        label: "Balance sheet",
        icon: Scale,
        to: "/reports/balance-sheet",
        permission: "report.view_profit",
      },
      {
        label: "Sales by service",
        icon: PieChart,
        to: "/reports/sales",
        permission: "report.view",
      },
      {
        label: "Receivables ageing",
        icon: HandCoins,
        to: "/reports/receivables",
        permission: "report.view",
      },
      {
        label: "Payables ageing",
        icon: FileSpreadsheet,
        to: "/reports/payables",
        permission: "report.view",
      },
    ],
  },
  {
    kind: "group",
    id: "marketing",
    label: "Marketing",
    icon: Megaphone,
    items: [
      { label: "Social Overview", icon: Megaphone, to: "/marketing" },
      { label: "Campaigns", icon: Activity, to: "/marketing/campaigns" },
      { label: "Meta Ads", icon: BarChart3, to: "/marketing/meta-ads" },
      { label: "Meta Leads", icon: UserPlus, to: "/marketing/meta-leads" },
      { label: "WhatsApp", icon: MessageCircle, to: "/marketing/whatsapp" },
      { label: "Automations", icon: Send, to: "/marketing/automations", badge: "New" },
    ],
  },
  {
    kind: "group",
    id: "team",
    label: "Team & access",
    icon: ShieldCheck,
    items: [
      { label: "Workspace", icon: ShieldCheck, to: "/admin" },
      { label: "Users", icon: UserCog, to: "/admin/users", permission: "user.manage" },
      {
        label: "Roles & Permissions",
        icon: KeyRound,
        to: "/admin/roles",
        permission: "role.permissions",
      },
      { label: "Teams", icon: UsersRound, to: "/admin/teams", permission: "user.manage" },
      { label: "Audit log", icon: ScrollText, to: "/admin/audit", permission: "audit.view" },
    ],
  },
  { kind: "link", label: "Settings", icon: Settings, to: "/settings" },
];

/** Settings has its own side menu, as in the reference design. */
export type SettingsSection = { label: string; items: (NavItem & { description: string })[] };

export const SETTINGS_NAV: SettingsSection[] = [
  {
    label: "General",
    items: [
      {
        label: "Overview",
        icon: LayoutDashboard,
        to: "/settings",
        description: "Connections and every settings page at a glance.",
      },
      {
        label: "Organization",
        icon: Landmark,
        to: "/settings/organization",
        description: "Company details, contact information, social links and branches.",
      },
      {
        label: "Appearance",
        icon: Palette,
        to: "/settings/appearance",
        description: "Theme, sidebar width and text size on this browser.",
      },
      {
        label: "Login security",
        icon: ShieldCheck,
        to: "/settings/security",
        description: "Your password, signed-in devices, two-step login and recent sign-ins.",
      },
      {
        label: "Notifications",
        icon: Bell,
        to: "/settings/notifications",
        description: "Team alerts for new bookings, payments, ticket deadlines and leads.",
      },
      {
        label: "Customer documents",
        icon: FileText,
        to: "/settings/documents",
        description: "Letterhead, footer and terms printed on invoices and vouchers.",
      },
    ],
  },
  {
    label: "Integrations",
    items: [
      {
        label: "Integrations",
        icon: Workflow,
        to: "/settings/integrations",
        description: "Services this workspace is connected to.",
      },
      {
        label: "Payment gateways",
        icon: Wallet,
        to: "/settings/payments",
        description: "bKash, Nagad and SSLCommerz for invoice payment links.",
      },
      {
        label: "AI assistant",
        icon: Sparkles,
        to: "/settings/ai",
        description: "Draft itineraries and replies to WhatsApp enquiries.",
      },
      {
        label: "API & Webhooks",
        icon: KeyRound,
        to: "/settings/api",
        description: "API keys and outgoing webhooks for other systems.",
      },
    ],
  },
];

export function visibleItems(items: NavItem[], can: (code: string) => boolean) {
  return items.filter((item) => !item.permission || can(item.permission));
}

function matches(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(`${to}/`);
}

/**
 * The nav path that best matches the current page: the longest one that is a
 * prefix of it. So /clients/123 marks Clients, and /clients/ledger marks
 * Client ledger rather than Clients.
 */
export function findActivePath(pathname: string, paths: string[]): string | undefined {
  let best: string | undefined;
  for (const to of paths) {
    if (matches(pathname, to) && (!best || to.length > best.length)) best = to;
  }
  return best;
}

export function navGroupItems(id: string): NavItem[] {
  const group = NAV.find((e) => e.kind === "group" && e.id === id);
  return group && group.kind === "group" ? group.items : [];
}
