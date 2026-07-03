"use client"

import { useMemo } from "react"
import { usePathname } from "next/navigation"

import { useBreadcrumbContext } from "@/contexts/breadcrumb-context"

import { useTranslations } from "@/providers/i18n-provider"

export interface BreadcrumbItem {
  title: string
  href?: string
}

const NON_NAVIGABLE_SEGMENTS = new Set(["logistics", "sales"])

export function useBreadcrumbs(): BreadcrumbItem[] {
  const pathname = usePathname()
  const { breadcrumbs } = useBreadcrumbContext()
  const t = useTranslations("navigation")

  const fallbackBreadcrumbs = useMemo(
    () => buildBreadcrumbsFromPath(pathname, t),
    [pathname, t]
  )

  return breadcrumbs.length > 0 ? breadcrumbs : fallbackBreadcrumbs
}

export function buildBreadcrumbsFromPath(pathname: string, t: (key: string) => string): BreadcrumbItem[] {
  const pathSegments = pathname.split("/").filter(Boolean)
  const breadcrumbs: BreadcrumbItem[] = []

  if (pathSegments.length === 0) {
    return breadcrumbs
  }

  let currentPath = ""

  for (let i = 0; i < pathSegments.length; i++) {
    const segment = pathSegments[i]
    currentPath += `/${segment}`

    if (isDynamicSegment(segment)) {
      continue
    }

    const title = getBreadcrumbTitle(segment, pathSegments.slice(0, i + 1), t)
    const isLast =
      i === pathSegments.length - 1 ||
      (i < pathSegments.length - 1 && isDynamicSegment(pathSegments[i + 1]))

    const shouldDisableLink = NON_NAVIGABLE_SEGMENTS.has(segment)

    breadcrumbs.push({
      title,
      href: isLast || shouldDisableLink ? undefined : currentPath,
    })
  }

  return breadcrumbs
}

const SEGMENT_MAP: Record<string, string> = {
  "fleet": "fleet.label",
  "vehicles": "fleet.vehicles",
  "drivers": "fleet.drivers",
  "logistics": "logistics.label",
  "gps": "gps.label",
  "tools": "tools.label",
  "sales": "sales.label",
  "products": "catalog.products",
  "product-groups": "catalog.productGroups",
  "client-groups": "sales.clientGroups",
  "price-lists": "catalog.priceLists",
  "discounts": "catalog.discounts",
  "clients": "sales.clients",
  "suppliers": "sales.suppliers",
  "partners": "subcontracting.partners",
  "carriers": "subcontracting.carriers",
  "partner-contracts": "subcontracting.partnerContracts",
  "imports": "imports",
  "preferences": "settings",
  "settings": "settings",
  "orders": "logistics.orders",
  "routes": "logistics.routes",
  "dispatch": "logistics.dispatch",
  "dock-calendar": "logistics.dockCalendar",
  "dock-operations": "logistics.dockOperations",
  "plans": "logistics.plans",
  "vehicle-requests": "subcontracting.vehicleRequests",
  "vehicle-bookings": "subcontracting.vehicleBookings",
  "invoices": "subcontracting.invoices",
  "dispatch-history": "logistics.dispatchHistory",
  "locations": "logistics.locations",
  "vehicle-location-estimator": "vehicleLocationEstimator",
  "load-planner": "loadPlanner",
  "zone": "logistics.zones",
  "zones": "logistics.zones",
  "document-types": "maintenance.label", // Fallback or approximation
  "vehicle-document-types": "fleet.vehicles", // Generic fallback
  "employee-document-types": "hr.label", // Generic fallback
  "alerts": "monitoring.alerts",
  "documents": "documents",
  "fuel-logs": "fuelLogs",
  "vehicle-expense-logs": "fleet.expenseLogs",
  "vehicle-expense-types": "fleet.label",
  "vehicle-types": "fleet.label",
  "schedules": "reminders.label", // Generic fallback
  "geo": "geo",
  "info": "Info", // 'tabs.info' usually
  "users": "hr.users",
  "hr": "hr.label",
  "monitoring": "monitoring.label",
  "maintenance": "maintenance.label",
  "inspection": "inspection.label",
  "forms": "inspection.forms",
  "submissions": "inspection.submissions",
  "live-map": "gps.liveMap",
  "vehicle-timeline": "gps.vehicleTimeline",
  "passengers": "gps.passengers",
}

function isDynamicSegment(segment: string): boolean {
  if (SEGMENT_MAP[segment]) {
    return false
  }

  // Check if the segment looks like an ID (UUID, number, etc.)
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(segment) ||
    /^\d+$/.test(segment) ||
    segment.length > 25 // Assume very long segments are IDs (increased from 10)
}

function getBreadcrumbTitle(segment: string, fullPath: string[], t: (key: string) => string): string {
  // Try to find a translation key
  let translationKey = SEGMENT_MAP[segment]

  // Special handling for nested routes
  if (fullPath.length >= 2) {
    const parent = fullPath[fullPath.length - 2]
    const current = segment

    // Handle specific nested routes - for vehicle detail pages, show the section name
    if (parent === "vehicles" && (current === "fuel-logs" || current === "documents" || current === "schedules" || current === "info")) {
      translationKey = SEGMENT_MAP[current] || current
    }
    if (parent === "drivers" && (current === "schedules" || current === "info")) {
      translationKey = SEGMENT_MAP[current] || current
    }
    if (parent === "clients" && (current === "locations" || current === "routes" || current === "info")) {
      translationKey = SEGMENT_MAP[current] || current
    }
  }

  // If we have a key, try to translate it
  if (translationKey) {
    // Check if it's a dotted key (likely real translation key)
    if (translationKey.includes('.')) {
      return t(translationKey)
    }
    // If it's a simple key (like 'fuelLogs'), try translating it directly or fallback
    const translated = t(translationKey)
    if (translated !== translationKey) return translated;
  }

  return formatTitle(segment)
}

function formatTitle(segment: string): string {
  // Convert kebab-case to Title Case
  return segment
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
