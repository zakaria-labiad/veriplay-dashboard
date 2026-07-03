import {
  BellRing,
  Building2,
  BriefcaseBusiness,
  ClipboardList,
  Globe,
  Home,
  Package,
  Settings,
  UserCircle,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  translationKey?: string
  label?: string
  href?: string
  icon?: LucideIcon
  children?: NavItem[]
  section?: boolean
  badge?: string
  hideInSidebar?: boolean
}

export const navigationConfig: NavItem[] = [
  {
    translationKey: "home",
    href: "/analytics",
    icon: Home,
  },
  {
    translationKey: "sales.label",
    icon: Building2,
    children: [
      {
        translationKey: "sales.clients",
        href: "/clients",
        icon: Building2,
      },
      {
        translationKey: "sales.clientGroups",
        href: "/client-groups",
        icon: Building2,
      },
    ],
  },
  {
    translationKey: "hr.label",
    icon: Users,
    children: [
      {
        translationKey: "hr.users",
        href: "/users",
        icon: UserCircle,
      },
      {
        translationKey: "hr.employees",
        href: "/employees",
        icon: Users,
      },
    ],
  },
  {
    translationKey: "work.label",
    icon: BriefcaseBusiness,
    children: [
      {
        translationKey: "work.projects",
        href: "/projects",
        icon: BriefcaseBusiness,
      },
      {
        translationKey: "work.inventory",
        href: "/inventory",
        icon: Package,
      },
      {
        translationKey: "work.tasks",
        href: "/tasks",
        icon: ClipboardList,
      },
      {
        translationKey: "work.subscriptions",
        href: "/subscriptions",
        icon: Wrench,
      },
      {
        translationKey: "work.notifications",
        href: "/notifications",
        icon: BellRing,
      },
    ],
  },
  {
    label: "Geo",
    icon: Globe,
    children: [
      {
        translationKey: "logistics.geofences",
        href: "/geofences",
        icon: Globe,
      },
    ],
  },
  {
    translationKey: "settings",
    href: "/settings",
    icon: Settings,
  },
]

export interface SecondaryNavItem {
  id: string
  translationKey: string
  href: string
  icon: LucideIcon
}

export const secondaryNavigation: SecondaryNavItem[] = []
