import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { BadgeCheck, ChevronRight, ExternalLink, LogOut } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BrandLogo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  NAV,
  findActivePath,
  visibleItems,
  type NavGroup,
  type NavItem,
} from "@/components/nav-config";
import { useAppearance } from "@/hooks/use-appearance";
import { can, membershipQuery } from "@/lib/org";
import { supabase } from "@/integrations/supabase/client";

const OPEN_GROUPS_KEY = "travello-nav-open";

function readOpenGroups(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(OPEN_GROUPS_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function useNavModel() {
  const { data: membership } = useQuery(membershipQuery);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return useMemo(() => {
    const allowed = (code: string) => can(membership, code);
    const entries = NAV.map((entry) =>
      entry.kind === "group" ? { ...entry, items: visibleItems(entry.items, allowed) } : entry,
    ).filter((entry) => entry.kind === "link" || entry.items.length > 0);

    const paths = entries.flatMap((entry) =>
      entry.kind === "group" ? entry.items.map((i) => i.to as string) : [entry.to as string],
    );
    return { entries, activePath: findActivePath(pathname, paths) };
  }, [membership, pathname]);
}

function useCloseOnMobile() {
  const { isMobile, setOpenMobile } = useSidebar();
  return useCallback(() => {
    if (isMobile) setOpenMobile(false);
  }, [isMobile, setOpenMobile]);
}

function TopLink({ item, active }: { item: NavItem; active: boolean }) {
  const close = useCloseOnMobile();
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild tooltip={item.label} isActive={active}>
        <Link to={item.to} onClick={close}>
          <item.icon />
          <span>{item.label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function GroupMenu({
  group,
  activePath,
  open,
  onOpenChange,
}: {
  group: NavGroup;
  activePath: string | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state, isMobile } = useSidebar();
  const close = useCloseOnMobile();
  const containsActive = group.items.some((i) => i.to === activePath);

  // Icons-only sidebar: each group opens as a menu beside the rail.
  if (state === "collapsed" && !isMobile) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton tooltip={group.label} isActive={containsActive}>
              <group.icon />
              <span>{group.label}</span>
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" className="min-w-52">
            <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {group.items.map((item) => (
              <DropdownMenuItem key={item.to} asChild>
                <Link to={item.to} data-active={item.to === activePath || undefined}>
                  <item.icon />
                  <span>{item.label}</span>
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible open={open} onOpenChange={onOpenChange} asChild className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={group.label} className={containsActive ? "font-medium" : ""}>
            <group.icon />
            <span>{group.label}</span>
            <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {group.items.map((item) => (
              <SidebarMenuSubItem key={item.to}>
                <SidebarMenuSubButton asChild isActive={item.to === activePath}>
                  <Link to={item.to} onClick={close}>
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="ml-auto rounded-full bg-brand-orange/15 px-1.5 py-px text-[10px] font-semibold text-[oklch(0.5_0.16_45)] dark:text-brand-orange">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

function AppSidebar() {
  const { data: membership } = useQuery(membershipQuery);
  const { entries, activePath } = useNavModel();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [openGroups, setOpenGroups] = useState<string[]>(readOpenGroups);

  const setGroupOpen = (id: string, open: boolean) => {
    setOpenGroups((current) => {
      const next = open ? [...new Set([...current, id])] : current.filter((g) => g !== id);
      window.localStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify(next));
      return next;
    });
  };

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <BrandLogo className="size-7 shrink-0" />
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-semibold leading-tight">
              {membership?.organization.name ?? "Travello-Manager"}
            </p>
            <p className="truncate text-xs text-muted-foreground">{membership?.role.name ?? "—"}</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu className="gap-0.5">
            {entries.map((entry) =>
              entry.kind === "link" ? (
                <TopLink key={entry.to} item={entry} active={entry.to === activePath} />
              ) : (
                <GroupMenu
                  key={entry.id}
                  group={entry}
                  activePath={activePath}
                  open={
                    openGroups.includes(entry.id) ||
                    entry.items.some((i) => i.to === activePath)
                  }
                  onOpenChange={(open) => setGroupOpen(entry.id, open)}
                />
              ),
            )}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Travello website">
              <a href="/" target="_blank" rel="noreferrer">
                <ExternalLink />
                <span>Travello website</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleSignOut}
              tooltip="Sign out"
              className="text-destructive hover:text-destructive"
            >
              <LogOut />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { data: membership } = useQuery(membershipQuery);
  const { appearance, update } = useAppearance();

  return (
    <SidebarProvider
      open={appearance.sidebar === "full"}
      onOpenChange={(open) => update({ sidebar: open ? "full" : "icons" })}
    >
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 grid h-14 grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] items-center gap-2 border-b bg-background/85 px-3 backdrop-blur sm:gap-3 sm:px-4">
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
