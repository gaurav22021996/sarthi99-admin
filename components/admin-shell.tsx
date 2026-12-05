"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Audit01Icon,
  Calendar03Icon,
  CheckmarkBadge01Icon,
  CreditCardIcon,
  DashboardSquare01Icon,
  Flag02Icon,
  HierarchySquare01Icon,
  LockIcon,
  Logout01Icon,
  Settings02Icon,
  Shield01Icon,
  UserCheck01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";

import { useAdminAuth } from "@/components/providers";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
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
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

interface NavItem {
  title: string;
  href: string;
  icon: typeof DashboardSquare01Icon;
  roles: string[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Dashboard",
        href: "/",
        icon: DashboardSquare01Icon,
        roles: ["content_reviewer", "moderator", "ops_admin", "super_admin"],
      },
    ],
  },
  {
    label: "Review & Safety",
    items: [
      {
        title: "Verification Queue",
        href: "/verify",
        icon: CheckmarkBadge01Icon,
        roles: ["content_reviewer", "moderator", "super_admin"],
      },
      {
        title: "Reports & Takedowns",
        href: "/reports",
        icon: Flag02Icon,
        roles: ["content_reviewer", "moderator", "super_admin"],
      },
    ],
  },
  {
    label: "Users & Billing",
    items: [
      {
        title: "Users & Creators",
        href: "/users",
        icon: UserGroupIcon,
        roles: ["moderator", "ops_admin", "super_admin"],
      },
      {
        title: "Subscription Orders",
        href: "/orders",
        icon: CreditCardIcon,
        roles: ["super_admin"],
      },
    ],
  },
  {
    label: "Catalog & Operations",
    items: [
      {
        title: "Taxonomy & Exams",
        href: "/taxonomy",
        icon: HierarchySquare01Icon,
        roles: ["ops_admin", "super_admin"],
      },
      {
        title: "Exam Calendar",
        href: "/exam-calendar",
        icon: Calendar03Icon,
        roles: ["ops_admin", "super_admin"],
      },
      {
        title: "Ops, Vault & Broadcasts",
        href: "/ops",
        icon: Settings02Icon,
        roles: ["ops_admin", "super_admin"],
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        title: "Admin Team",
        href: "/team",
        icon: UserCheck01Icon,
        roles: ["super_admin"],
      },
      {
        title: "Audit Logs",
        href: "/audit-logs",
        icon: Audit01Icon,
        roles: ["content_reviewer", "moderator", "ops_admin", "super_admin"],
      },
    ],
  },
];

function formatRole(role: string) {
  return role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function AdminShell({
  title,
  breadcrumbs,
  actions,
  children,
}: {
  title: string;
  breadcrumbs?: { label: string; href?: string }[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { admin, isLoading, hasRole, logout } = useAdminAuth();

  if (isLoading || !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="flex w-full max-w-md flex-col gap-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  const initials = admin.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="border-b border-sidebar-border px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <HugeiconsIcon icon={Shield01Icon} strokeWidth={2} className="size-4" />
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-xs font-semibold">Sarthi99 Admin</span>
              <span className="truncate text-[0.65rem] text-muted-foreground">
                Content & Ops Console
              </span>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => hasRole(...item.roles));
            if (visibleItems.length === 0) return null;
            return (
              <SidebarGroup key={group.label}>
                <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {visibleItems.map((item) => {
                      const active =
                        item.href === "/"
                          ? pathname === "/"
                          : pathname === item.href || pathname.startsWith(`${item.href}/`);
                      return (
                        <SidebarMenuItem key={item.href}>
                          <SidebarMenuButton
                            isActive={active}
                            render={<Link href={item.href} />}
                          >
                            <HugeiconsIcon icon={item.icon} strokeWidth={2} />
                            <span>{item.title}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            );
          })}
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" className="h-auto w-full justify-start gap-2 px-2 py-1.5" />
              }
            >
              <Avatar className="size-7">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col text-left">
                <span className="truncate text-xs font-medium">{admin.name}</span>
                <span className="truncate text-[0.65rem] text-muted-foreground">
                  {formatRole(admin.role)}
                </span>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-56">
              <DropdownMenuLabel className="flex flex-col gap-0.5">
                <span className="truncate text-xs font-medium text-foreground">{admin.name}</span>
                <span className="truncate text-[0.65rem] text-muted-foreground">{admin.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem render={<Link href="/change-password" />}>
                  <HugeiconsIcon icon={LockIcon} strokeWidth={2} />
                  <span>Change Password</span>
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={() => void logout()}>
                  <HugeiconsIcon icon={Logout01Icon} strokeWidth={2} />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4">
          <div className="flex items-center gap-2">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/" />}>Admin</BreadcrumbLink>
                </BreadcrumbItem>
                {breadcrumbs?.map((b, idx) => (
                  <React.Fragment key={`${b.label}-${idx}`}>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      {b.href ? (
                        <BreadcrumbLink render={<Link href={b.href} />}>{b.label}</BreadcrumbLink>
                      ) : (
                        <BreadcrumbPage>{b.label}</BreadcrumbPage>
                      )}
                    </BreadcrumbItem>
                  </React.Fragment>
                ))}
                {(!breadcrumbs || breadcrumbs.length === 0) && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{title}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{formatRole(admin.role)}</Badge>
            {actions}
          </div>
        </header>

        <main className="flex flex-1 flex-col gap-4 p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          </div>
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
