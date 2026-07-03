import {
  CalendarCheck,
  ClipboardCheck,
  LayoutDashboard,
  Settings,
  UserCog,
  UsersRound
} from "lucide-react";

import { routes } from "@/constants/routes";

export const navigationByRole = {
  Admin: [
    { href: routes.dashboard, label: "Dashboard", labelKey: "dashboard", icon: LayoutDashboard },
    { href: routes.players, label: "Players", labelKey: "players", icon: UsersRound },
    { href: routes.managers, label: "Managers", labelKey: "managers", icon: UserCog },
    { href: routes.attendances, label: "Attendances", labelKey: "attendances", icon: ClipboardCheck },
    { href: routes.matches, label: "Matches", labelKey: "matches", icon: CalendarCheck },
    { href: routes.settings, label: "Settings", labelKey: "settings", icon: Settings }
  ],
  SubAdmin: [
    { href: routes.dashboard, label: "Dashboard", labelKey: "dashboard", icon: LayoutDashboard },
    { href: routes.players, label: "Players", labelKey: "players", icon: UsersRound },
    { href: routes.managers, label: "Managers", labelKey: "managers", icon: UserCog },
    { href: routes.attendances, label: "Attendances", labelKey: "attendances", icon: ClipboardCheck },
    { href: routes.matches, label: "Matches", labelKey: "matches", icon: CalendarCheck }
  ],
  Manager: [{ href: routes.today, label: "Matches calendar", labelKey: "matchesCalendar", icon: CalendarCheck }],
  Player: [{ href: routes.today, label: "Matches calendar", labelKey: "matchesCalendar", icon: CalendarCheck }]
} as const;
