"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  LoaderCircle,
  LogOut,
  Menu
} from "lucide-react";

import { LanguageSwitcher } from "@/components/common/language-switcher";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { navigationByRole } from "@/constants/navigation";
import { roleHomeRoutes, routes } from "@/constants/routes";
import { clearTokens } from "@/lib/auth/token-storage";
import { notifyAlert } from "@/lib/alerts";
import { captureMonitoringEvent } from "@/lib/monitoring";
import { useTranslations } from "@/providers/i18n-provider";
import type { RoleName } from "@/types/auth.types";
import type { User } from "@/types/users.types";
import { cn } from "@/utils/cn";

export function AppShell({
  role,
  user,
  children
}: {
  role: RoleName;
  user: User | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const tShell = useTranslations("shell");
  const tNavigation = useTranslations("navigation");
  const tCommon = useTranslations("common");
  const [signingOut, setSigningOut] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const nav = navigationByRole[role];
  const roleHome = roleHomeRoutes[role];
  const appPathname = pathname;
  const roleLabel = tShell(`roles.${role}`);
  const userName = user?.full_name?.trim() || "VeriPlay";
  const userEmail = user?.email || tShell("attendanceManagement");
  const userInitial = userName.charAt(0).toUpperCase();
  const avatarColor = getAvatarColor(userName);
  const hasMobileNavigation = role === "Manager" || role === "Player";
  const isMatchDetailsPage = /^\/matches\/\d+$/.test(appPathname);

  function logout() {
    setSigningOut(true);
    clearTokens();
    notifyAlert({ title: tCommon("signedOut"), variant: "success" });
    captureMonitoringEvent("logout", { role });
    router.push(routes.login);
  }

  function getNavLabel(item: { label: string; labelKey?: string }) {
    return item.labelKey ? tNavigation(item.labelKey) : item.label;
  }

  return (
    <div
      className={cn(
        "grid min-h-screen bg-neutral-50 transition-[grid-template-columns] duration-200 ease-out",
        isSidebarCollapsed
          ? "md:grid-cols-[48px_minmax(0,1fr)]"
          : "md:grid-cols-[176px_minmax(0,1fr)]"
      )}
    >
      <aside
        className={cn(
          "hidden h-screen overflow-hidden pl-4 pr-3 py-4 transition-[width] duration-200 ease-out md:block",
          isSidebarCollapsed ? "w-14" : "w-[184px]"
        )}
      >
        <div className="mb-7 flex h-9 items-start">
          <div
            className={cn(
              "min-w-0 flex-1 whitespace-nowrap transition-opacity duration-150",
              isSidebarCollapsed ? "pointer-events-none opacity-0" : "opacity-100"
            )}
            aria-hidden={isSidebarCollapsed}
          >
            <div className="text-base font-semibold text-neutral-900">VeriPlay</div>
            <div className="text-xs font-medium text-neutral-500">{roleLabel}</div>
          </div>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className={cn(
              "h-7 w-7 shrink-0 rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800",
              isSidebarCollapsed && "pr-0.5"
            )}
            aria-label={tShell(isSidebarCollapsed ? "expandNavigation" : "collapseNavigation")}
            aria-expanded={!isSidebarCollapsed}
            title={tShell(isSidebarCollapsed ? "expandNavigation" : "collapseNavigation")}
            onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
          >
            {isSidebarCollapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <ChevronsLeft className="h-4 w-4" />
            )}
          </Button>
        </div>
        <nav className="space-y-1.5">
          {nav.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              appPathname === item.href ||
              (item.href !== roleHome && appPathname.startsWith(`${item.href}/`)) ||
              (hasMobileNavigation && isMatchDetailsPage);

            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                aria-label={isSidebarCollapsed ? getNavLabel(item) : undefined}
                title={isSidebarCollapsed ? getNavLabel(item) : undefined}
                className={cn(
                  "group flex h-9 items-center gap-3 text-sm font-medium transition-colors",
                  isActive ? "text-primary-700" : "text-neutral-700 hover:text-primary-700"
                )}
              >
                <span
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center group-hover:text-primary-700",
                    isActive ? "text-primary-700" : "text-neutral-500"
                  )}
                >
                  <Icon className="h-[18px] w-[18px] stroke-[1.8]" />
                </span>
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate whitespace-nowrap transition-opacity duration-150",
                    isSidebarCollapsed ? "opacity-0" : "opacity-100"
                  )}
                  aria-hidden={isSidebarCollapsed}
                >
                  {getNavLabel(item)}
                </span>
                {isActive && !isSidebarCollapsed ? (
                  <ChevronRight className="h-4 w-4 shrink-0 text-primary-700" />
                ) : null}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="min-w-0 overflow-y-auto bg-white-50 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:m-2 md:max-h-[calc(100vh-1rem)] md:rounded-xl">
        <header className="sticky top-0 z-20 flex h-12 items-center justify-between gap-4 border-b border-neutral-200 bg-white-50 px-4">
          <Suspense fallback={<div className="h-5 w-32" />}>
            <BreadcrumbNav nav={nav} />
          </Suspense>

          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-9 w-9 shrink-0 rounded-full p-0"
                  aria-label={tShell("accountMenu")}
                >
                  <span
                    className={cn(
                      "grid h-8 w-8 place-items-center rounded-full text-sm font-semibold text-white-50",
                      avatarColor
                    )}
                  >
                    {userInitial}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="py-1.5">
                <DropdownMenuLabel>
                  <div className="truncate text-sm font-semibold text-neutral-900">{userName}</div>
                  <div className="truncate text-xs font-normal text-neutral-500">{userEmail}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <LanguageSwitcher />
                <DropdownMenuItem
                  className="text-danger-700 focus:bg-danger-50 focus:text-danger-700"
                  disabled={signingOut}
                  onSelect={logout}
                >
                  {signingOut ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogOut className="h-4 w-4" />
                  )}
                  {signingOut ? tShell("signingOut") : tShell("signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {hasMobileNavigation ? (
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="md:hidden"
                    aria-label={tShell("openNavigation")}
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="bottom-0 left-auto right-0 top-0 h-screen w-[82vw] max-w-xs translate-x-0 translate-y-0 rounded-none p-0">
                  <div className="flex h-full flex-col">
                    <div className="border-b border-neutral-200 px-5 py-5">
                      <DialogTitle>VeriPlay</DialogTitle>
                      <DialogDescription className="mt-1">
                        {roleLabel} {tShell("navigation")}
                      </DialogDescription>
                    </div>
                    <nav className="flex-1 p-3" aria-label={`${roleLabel} ${tShell("navigation")}`}>
                      {nav.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                          appPathname === item.href || (hasMobileNavigation && isMatchDetailsPage);

                        return (
                          <Link
                            key={item.href + item.label}
                            href={item.href}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                              "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                              isActive
                                ? "bg-primary-50 text-primary-700"
                                : "text-neutral-700 hover:bg-neutral-100"
                            )}
                          >
                            <Icon className="h-5 w-5" />
                            <span>{getNavLabel(item)}</span>
                          </Link>
                        );
                      })}
                    </nav>
                    <div className="border-t border-neutral-200 p-3">
                      <Button
                        type="button"
                        variant="ghost"
                        className="w-full justify-start text-danger-700 hover:bg-danger-50 hover:text-danger-700"
                        disabled={signingOut}
                        onClick={logout}
                      >
                        {signingOut ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                        ) : (
                          <LogOut className="h-4 w-4" />
                        )}
                        {signingOut ? tShell("signingOut") : tShell("signOut")}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            ) : null}
          </div>
        </header>
        <div className="p-3 sm:p-4">{children}</div>
      </main>
    </div>
  );
}

function BreadcrumbNav({
  nav
}: {
  nav: ReadonlyArray<{ href: string; label: string; labelKey?: string }>;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tNavigation = useTranslations("navigation");
  const tShell = useTranslations("shell");
  const breadcrumbs = getBreadcrumbs(pathname, searchParams.get("tab"), nav, tNavigation);

  return (
    <nav className="flex min-w-0 items-center gap-2 text-[13px]" aria-label={tShell("breadcrumb")}>
      {breadcrumbs.map((item, index) => {
        const isLast = index === breadcrumbs.length - 1;

        return (
          <div key={`${item.href}-${item.label}`} className="flex min-w-0 items-center gap-2">
            {index > 0 ? <span className="text-neutral-400">/</span> : null}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="truncate font-medium text-neutral-500 transition-colors hover:text-primary-700"
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? "page" : undefined}
                className={cn(
                  "truncate font-semibold",
                  isLast ? "text-neutral-800" : "text-neutral-500"
                )}
              >
                {item.label}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}

type BreadcrumbItem = {
  label: string;
  href?: string;
};

const tabLabelKeys: Record<string, string> = {
  details: "details",
  matches: "matches",
  overview: "overview",
  players: "players",
  attendance: "attendance",
  timeline: "timeline",
  settings: "settings"
};

const segmentLabelKeys: Record<string, string> = {
  dashboard: "dashboard",
  matches: "matches",
  players: "players",
  managers: "managers",
  attendances: "attendances",
  today: "today",
  settings: "settings",
  import: "import"
};

const avatarColors = [
  "bg-primary-700",
  "bg-warning-600",
  "bg-info-700",
  "bg-success-700",
  "bg-primary-800",
  "bg-warning-700"
];

function getBreadcrumbs(
  pathname: string,
  activeTab: string | null,
  nav: ReadonlyArray<{ href: string; label: string; labelKey?: string }>,
  t: (key: string) => string
): BreadcrumbItem[] {
  const segments = pathname.split("/").filter(Boolean);

  if (!segments.length) {
    return [{ label: t("dashboard") }];
  }

  const items: BreadcrumbItem[] = segments.map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const navItem = nav.find((item) => item.href === href);
    const segmentLabelKey = segmentLabelKeys[segment];

    return {
      href,
      label: navItem?.labelKey
        ? t(navItem.labelKey)
        : segmentLabelKey
          ? t(segmentLabelKey)
          : formatSegmentLabel(segment)
    };
  });

  const breadcrumbs = items;
  const isDetailsPage =
    segments.length === 2 &&
    ["players", "managers", "matches"].includes(segments[0]) &&
    /^\d+$/.test(segments[1]);
  const defaultTab = segments[0] === "matches" ? "overview" : "details";
  const currentTabKey = (activeTab && tabLabelKeys[activeTab]) ?? tabLabelKeys[defaultTab];

  if (isDetailsPage && currentTabKey) {
    breadcrumbs.push({ label: t(currentTabKey) });
  }

  return breadcrumbs;
}

function formatSegmentLabel(segment: string) {
  return segment
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getAvatarColor(seed: string) {
  const hash = Array.from(seed).reduce((total, char) => total + char.charCodeAt(0), 0);

  return avatarColors[hash % avatarColors.length];
}
