import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Megaphone,
  MessageCircle,
  UserPlus,
  BookOpen,
  Briefcase,
  CalendarClock,
  FileText,
  LayoutDashboard,
  KeyRound,
  LogOut,
  NotebookPen,
  Package,
  Plane,
  Scale,
  PlaneTakeoff,
  Plug,
  Radar,
  Receipt,
  ScrollText,
  Settings,
  ShieldCheck,
  Stamp,
  Truck,
  UserCog,
  Users,
  UsersRound,
  Wallet,
  Webhook,
  Landmark,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { BrandLogo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { membershipQuery } from "@/lib/org";
import { supabase } from "@/integrations/supabase/client";

type NavItem = {
  label: string;
  icon: typeof LayoutDashboard;
  to?:
    | "/dashboard"
    | "/accounting"
    | "/accounts"
    | "/settings"
    | "/clients"
    | "/clients/ledger"
    | "/tickets"
    | "/suppliers"
    | "/suppliers/ledger"
    | "/airlines"
    | "/bookings"
    | "/gds"
    | "/visa"
    | "/visa/ledger"
    | "/packages"
    | "/invoices"
    | "/payments"
    | "/expenses"
    | "/journal"
    | "/ledger"
    | "/admin"
    | "/admin/users"
    | "/admin/roles"
    | "/admin/teams"
    | "/admin/integrations"
    | "/admin/api"
    | "/admin/audit"
    | "/marketing"
    | "/marketing/campaigns"
    | "/marketing/meta-ads"
    | "/marketing/meta-leads"
    | "/marketing/whatsapp";
};

const operations: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/dashboard" },
  { label: "Clients", icon: Users, to: "/clients" },
  { label: "Bookings", icon: CalendarClock, to: "/bookings" },
  { label: "Flight & Hotel Rates", icon: Radar, to: "/gds" },
  { label: "Air Tickets", icon: Plane, to: "/tickets" },
  { label: "Airlines", icon: PlaneTakeoff, to: "/airlines" },
  { label: "Visa Processing", icon: Stamp, to: "/visa" },
  { label: "Visa Ledger", icon: BookOpen, to: "/visa/ledger" },
  { label: "Tour Packages", icon: Package, to: "/packages" },
];

const finance: NavItem[] = [
  { label: "Invoices", icon: FileText, to: "/invoices" },
  { label: "Client Payments", icon: Wallet, to: "/payments" },
  { label: "Suppliers", icon: Truck, to: "/suppliers" },
  { label: "Client Ledger", icon: BookOpen, to: "/clients/ledger" },
  { label: "Supplier Ledger", icon: BookOpen, to: "/suppliers/ledger" },
  { label: "Expenses", icon: Receipt, to: "/expenses" },
  { label: "Accounting", icon: BookOpen, to: "/accounting" },
  { label: "Financial Accounts", icon: Landmark, to: "/accounts" },
  { label: "Journal", icon: NotebookPen, to: "/journal" },
  { label: "General Ledger", icon: Scale, to: "/ledger" },
];

const marketing: NavItem[] = [
  { label: "Social Overview", icon: Megaphone, to: "/marketing" },
  { label: "Campaigns", icon: Activity, to: "/marketing/campaigns" },
  { label: "Meta Ads", icon: BarChart3, to: "/marketing/meta-ads" },
  { label: "Meta Leads", icon: UserPlus, to: "/marketing/meta-leads" },
  { label: "WhatsApp", icon: MessageCircle, to: "/marketing/whatsapp" },
];

const admin: NavItem[] = [
  { label: "Workspace Admin", icon: ShieldCheck, to: "/admin" },
  { label: "User Management", icon: UserCog, to: "/admin/users" },
  { label: "Roles & Permissions", icon: KeyRound, to: "/admin/roles" },
  { label: "Teams Management", icon: UsersRound, to: "/admin/teams" },
  { label: "Integrations", icon: Plug, to: "/admin/integrations" },
  { label: "API & Webhooks", icon: Webhook, to: "/admin/api" },
  { label: "Audit Logs", icon: ScrollText, to: "/admin/audit" },
  { label: "Reports", icon: Briefcase },
  { label: "Settings", icon: Settings, to: "/settings" },
];

function NavGroup({ label, items }: { label: string; items: NavItem[] }) {
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.label}>
              {item.to ? (
                <SidebarMenuButton asChild tooltip={item.label}>
                  <Link
                    to={item.to}
                    activeOptions={{ exact: item.to === "/admin" || item.to === "/marketing" }}
                    activeProps={{ "data-active": true }}
                    onClick={() => {
                      if (isMobile) setOpenMobile(false);
                    }}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              ) : (
                <SidebarMenuButton
                  disabled
                  tooltip={`${item.label} — coming next`}
                  className="cursor-default opacity-50"
                >
                  <item.icon />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              )}
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { data: membership } = useQuery(membershipQuery);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <div className="flex items-center gap-2 px-2 py-1.5">
            <BrandLogo className="size-7" />
            <div className="min-w-0 group-data-[collapsible=icon]:hidden">
              <p className="truncate text-sm font-semibold leading-tight">
                {membership?.organization.name ?? "Travello-Manager"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {membership?.role.name ?? "—"}
              </p>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <NavGroup label="Operations" items={operations} />
          <NavGroup label="Finance" items={finance} />
          <NavGroup label="Marketing" items={marketing} />
          <NavGroup label="Administration" items={admin} />
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={handleSignOut} tooltip="Sign out">
                <LogOut />
                <span>Sign out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="grid h-14 grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] items-center gap-2 border-b px-3 sm:gap-3 sm:px-4">
          <SidebarTrigger className="size-9 shrink-0" />
          <Separator orientation="vertical" className="h-5 shrink-0" />
          <h1 className="min-w-0 truncate text-sm font-semibold">{title}</h1>
          {membership && (
            <Badge variant="secondary" className="shrink-0 gap-1">
              <BadgeCheck className="h-3 w-3" />
              {membership.organization.base_currency}
            </Badge>
          )}
          <ThemeToggle className="col-start-5" />
        </header>
        <div className="min-w-0 flex-1 overflow-x-hidden p-3 sm:p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
